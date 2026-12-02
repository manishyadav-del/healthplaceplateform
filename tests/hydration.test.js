/**
 * Phase 4 Automated QA & Security Test Suite: Hydration Tracking Module
 * Tests calculation helpers, Zod validation, HTTP API endpoints, goal management,
 * dashboard integration, and cross-user isolation.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  calculateHydrationProgress,
  summarizeHydrationEntries,
  formatDateKeyInTimezone,
} from '../src/lib/hydrationCalc.js';
import { waterIntakeSchema } from '../src/lib/validations.js';

const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

async function runHydrationTests() {
  console.log('================================================================');
  console.log('Phase 4 QA: Hydration Calculation, API, Goals & Security');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    // -------------------------------------------------------------
    // 1. Calculation & Validation Unit Tests
    // -------------------------------------------------------------
    const summary = summarizeHydrationEntries(
      [
        { amountMl: 250, beverageType: 'WATER' },
        { amountMl: 500, beverageType: 'WATER' },
        { amountMl: 200, beverageType: 'MILK' },
        { amountMl: 150, beverageType: 'JUICE' },
      ],
      { dailyTargetMl: 2000, isDisabled: false }
    );
    assert(
      summary.plainWaterMl === 750 &&
        summary.otherBeverageMl === 350 &&
        summary.remainingMl === 1250 &&
        summary.progressPercentage === 37.5 &&
        summary.recordsCount === 4,
      '1. Separates plain water (750ml) from other beverages (350ml) with accurate remaining & progress %'
    );

    const missingGoalSummary = summarizeHydrationEntries([{ amountMl: 500, beverageType: 'WATER' }], null);
    assert(
      missingGoalSummary.dailyTargetMl === 2000 && missingGoalSummary.progressPercentage === 25,
      '1. Handles missing goal safely using 2000ml default'
    );

    const zeroGoal = calculateHydrationProgress(500, 0, false);
    assert(
      zeroGoal.progressPercentage === null && zeroGoal.remainingMl === 0,
      '1. Safely handles zero target without dividing by zero'
    );

    const tzDay = formatDateKeyInTimezone('2026-12-01T21:00:00.000Z', 'Asia/Kolkata');
    assert(tzDay === '2026-12-02', '1. Timezone-aware grouping handles midnight boundaries');

    assert(
      !waterIntakeSchema.safeParse({ amountMl: 0, beverageType: 'WATER', consumedAt: new Date().toISOString() }).success,
      '1. Rejects zero amountMl'
    );
    assert(
      !waterIntakeSchema.safeParse({ amountMl: -100, beverageType: 'WATER', consumedAt: new Date().toISOString() }).success,
      '1. Rejects negative amountMl'
    );
    assert(
      !waterIntakeSchema.safeParse({ amountMl: 250, beverageType: 'SODA_POP', consumedAt: new Date().toISOString() }).success,
      '1. Rejects invalid beverageType'
    );
    assert(
      !waterIntakeSchema.safeParse({ amountMl: 250, beverageType: 'WATER', consumedAt: 'not-a-date' }).success,
      '1. Rejects invalid date'
    );

    // -------------------------------------------------------------
    // 2. Setup Two Isolated Users
    // -------------------------------------------------------------
    const passwordHash = await bcrypt.hash('HydrationTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `hydro_a_${ts}@healthplatform.org`, passwordHash, name: 'Hydration User A' },
    });
    userB = await prisma.user.create({
      data: { email: `hydro_b_${ts}@healthplatform.org`, passwordHash, name: 'Hydration User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    // -------------------------------------------------------------
    // 3. Authentication & Header Checks
    // -------------------------------------------------------------
    const unauthGet = await fetch(`${baseUrl}/api/journey/water`);
    assert(unauthGet.status === 401, '2. Unauthenticated GET /api/journey/water returns 401');

    const unauthGoals = await fetch(`${baseUrl}/api/journey/water/goals`);
    assert(unauthGoals.status === 401, '2. Unauthenticated GET /api/journey/water/goals returns 401');

    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'HydrationTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '2. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'HydrationTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '2. User B authenticated');

    // -------------------------------------------------------------
    // 4. Intake CRUD & Summary Recalculation
    // -------------------------------------------------------------
    const nowIso = new Date().toISOString();

    const addWaterRes = await fetch(`${baseUrl}/api/journey/water`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        userId: userB.id, // Attempted spoofing
        amountMl: 250,
        beverageType: 'WATER',
        consumedAt: nowIso,
        notes: 'Morning water',
      }),
    });
    const addWaterJson = await addWaterRes.json();
    assert(
      addWaterRes.status === 201 &&
        addWaterJson.entry?.userId === userA.id &&
        addWaterRes.headers.get('cache-control') === 'no-store',
      '3. POST creates plain water under session userId with Cache-Control: no-store'
    );
    const waterId = addWaterJson.entry.id;

    const addMilkRes = await fetch(`${baseUrl}/api/journey/water`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        amountMl: 300,
        beverageType: 'MILK',
        consumedAt: nowIso,
        notes: 'Evening milk',
      }),
    });
    const addMilkJson = await addMilkRes.json();
    assert(addMilkRes.status === 201, '3. POST creates MILK beverage entry');
    const milkId = addMilkJson.entry.id;

    // Goals API
    const getGoalRes = await fetch(`${baseUrl}/api/journey/water/goals`, { headers: { Cookie: cookieA } });
    assert(getGoalRes.status === 200, '3. GET /api/journey/water/goals returns default/active goal');

    const setGoalRes = await fetch(`${baseUrl}/api/journey/water/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ dailyTargetMl: 2500, isDisabled: false, notes: 'Active target' }),
    });
    const setGoalJson = await setGoalRes.json();
    assert(
      setGoalRes.status === 200 && setGoalJson.goal?.dailyTargetMl === 2500,
      '3. POST /api/journey/water/goals updates daily target to 2500ml'
    );

    // Retrieve history & check separated summary
    const todayDateStr = nowIso.split('T')[0];
    const histRes = await fetch(
      `${baseUrl}/api/journey/water?startDate=${todayDateStr}&endDate=${todayDateStr}&page=1&limit=10`,
      { headers: { Cookie: cookieA } }
    );
    const histJson = await histRes.json();
    assert(
      histRes.status === 200 &&
        histJson.todayPlainWaterMl === 250 &&
        histJson.todayOtherBeverageMl === 300 &&
        histJson.dailySummary?.remainingMl === 2250 &&
        histJson.entries?.length === 2,
      '4. GET history separates plain water (250ml) and other beverages (300ml) with accurate remaining target'
    );

    // Update water entry via PATCH & verify recalculation
    const patchRes = await fetch(`${baseUrl}/api/journey/water/${waterId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ amountMl: 500 }),
    });
    assert(patchRes.status === 200, '4. Owner PATCHes water intake to 500ml');

    const histAfterPatch = await fetch(`${baseUrl}/api/journey/water`, { headers: { Cookie: cookieA } });
    const histAfterPatchJson = await histAfterPatch.json();
    assert(
      histAfterPatchJson.todayPlainWaterMl === 500 &&
        histAfterPatchJson.dailySummary?.remainingMl === 2000 &&
        histAfterPatchJson.dailySummary?.progressPercentage === 20,
      '4. Summary recalculates accurately after PATCH (500ml / 2500ml = 20%)'
    );

    // -------------------------------------------------------------
    // 5. Cross-User Isolation (IDOR Prevention)
    // -------------------------------------------------------------
    const bRead = await fetch(`${baseUrl}/api/journey/water/${waterId}`, { headers: { Cookie: cookieB } });
    assert(bRead.status === 404, '5. Security: User B cannot read User A water record (404)');

    const bPatch = await fetch(`${baseUrl}/api/journey/water/${waterId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ amountMl: 100 }),
    });
    assert(bPatch.status === 404, '5. Security: User B cannot PATCH User A water record (404)');

    const bDelete = await fetch(`${baseUrl}/api/journey/water/${waterId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    assert(bDelete.status === 404, '5. Security: User B cannot DELETE User A water record (404)');

    // -------------------------------------------------------------
    // 6. Dashboard Integration & Delete Recalculation
    // -------------------------------------------------------------
    const overviewRes = await fetch(`${baseUrl}/api/dashboard/overview`, { headers: { Cookie: cookieA } });
    const overviewJson = await overviewRes.json();
    assert(
      overviewRes.status === 200 &&
        overviewJson.overview?.water?.todayPlainWaterMl === 500 &&
        overviewJson.overview?.water?.todayOtherBeverageMl === 300 &&
        overviewJson.overview?.water?.remainingMl === 2000 &&
        overviewJson.overview?.water?.progressPercentage === 20 &&
        Array.isArray(overviewJson.overview?.water?.recentEntries),
      '6. GET /api/dashboard/overview returns real hydration totals, progress, and recentEntries'
    );

    const delWater = await fetch(`${baseUrl}/api/journey/water/${waterId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(delWater.status === 200, '6. Owner deletes water entry');

    const histAfterDel = await fetch(`${baseUrl}/api/journey/water`, { headers: { Cookie: cookieA } });
    const histAfterDelJson = await histAfterDel.json();
    assert(
      histAfterDelJson.todayPlainWaterMl === 0 && histAfterDelJson.todayOtherBeverageMl === 300,
      '6. Summary recalculates after DELETE (0ml plain water, 300ml other beverage)'
    );

    await fetch(`${baseUrl}/api/journey/water/${milkId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });

    console.log('================================================================');
    console.log(`Phase 4 Hydration QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Hydration test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runHydrationTests();
