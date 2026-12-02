/**
 * Phase 6 Automated QA & Security Test Suite: Advanced Health Dashboard Integration
 * Tests /api/dashboard/overview, /api/dashboard/analytics, /api/dashboard/recent-activity,
 * empty/partial/complete states, timezone boundaries, and cross-user isolation.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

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

async function runDashboardTests() {
  console.log('================================================================');
  console.log('Phase 6 QA: Unified Dashboard Overview, Analytics & Activity');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    const passwordHash = await bcrypt.hash('DashboardTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `dash_a_${ts}@healthplatform.org`, passwordHash, name: 'Dashboard User A' },
    });
    userB = await prisma.user.create({
      data: { email: `dash_b_${ts}@healthplatform.org`, passwordHash, name: 'Dashboard User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    // -------------------------------------------------------------
    // 1. Unauthenticated Rejections
    // -------------------------------------------------------------
    const [u1, u2, u3] = await Promise.all([
      fetch(`${baseUrl}/api/dashboard/overview`),
      fetch(`${baseUrl}/api/dashboard/analytics`),
      fetch(`${baseUrl}/api/dashboard/recent-activity`),
    ]);
    assert(u1.status === 401, '1. Unauthenticated GET /api/dashboard/overview returns 401');
    assert(u2.status === 401, '1. Unauthenticated GET /api/dashboard/analytics returns 401');
    assert(u3.status === 401, '1. Unauthenticated GET /api/dashboard/recent-activity returns 401');

    // Authenticate User A & User B
    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'DashboardTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '1. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'DashboardTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '1. User B authenticated');

    // -------------------------------------------------------------
    // 2. Empty Dashboard State (No Fake Values)
    // -------------------------------------------------------------
    const emptyOverviewRes = await fetch(`${baseUrl}/api/dashboard/overview`, {
      headers: { Cookie: cookieA },
    });
    const emptyOverview = await emptyOverviewRes.json();
    assert(
      emptyOverviewRes.status === 200 &&
        emptyOverviewRes.headers.get('cache-control') === 'no-store' &&
        emptyOverview.overview?.weight === null &&
        emptyOverview.overview?.nutrition?.todayCalories === 0 &&
        emptyOverview.overview?.water?.todayPlainWaterMl === 0 &&
        emptyOverview.sleep === null &&
        Array.isArray(emptyOverview.recentActivity) &&
        emptyOverview.recentActivity.length === 0,
      '2. Empty dashboard returns null/0/[] without fabricated health records'
    );

    // -------------------------------------------------------------
    // 3. Seed Real Records for User A across All 4 Tracking Modules + Journal
    // -------------------------------------------------------------
    const now = new Date();
    const todayIso = now.toISOString();
    const yesterdayBed = new Date(now.getTime() - 9 * 60 * 60 * 1000);
    const todayWake = new Date(now.getTime() - 1 * 60 * 60 * 1000);

    await Promise.all([
      prisma.healthMeasurement.create({
        data: {
          userId: userA.id,
          type: 'WEIGHT',
          value: 71.4,
          unit: 'kg',
          recordedAt: now,
          notes: 'Morning weigh-in',
        },
      }),
      prisma.healthMeasurement.create({
        data: {
          userId: userA.id,
          type: 'BLOOD_PRESSURE',
          value: 118,
          secondaryValue: 76,
          systolic: 118,
          diastolic: 76,
          unit: 'mmHg',
          recordedAt: new Date(now.getTime() - 1000),
        },
      }),
      prisma.nutritionEntry.create({
        data: {
          userId: userA.id,
          foodName: 'Oats & Almonds',
          quantity: 1,
          servingUnit: '1 bowl',
          mealCategory: 'BREAKFAST',
          calories: 320,
          protein: 12.5,
          carbohydrates: 42,
          fat: 10,
          fiber: 6,
          date: now,
        },
      }),
      prisma.waterIntake.createMany({
        data: [
          { userId: userA.id, amountMl: 500, beverageType: 'WATER', date: now },
          { userId: userA.id, amountMl: 250, beverageType: 'MILK', date: now },
        ],
      }),
      prisma.sleepRecord.create({
        data: {
          userId: userA.id,
          bedtime: yesterdayBed,
          wakeTime: todayWake,
          durationMinutes: 480,
          quality: 'GOOD',
          nightAwakenings: 0,
          isNap: false,
          date: todayWake,
        },
      }),
      prisma.journalEntry.create({
        data: {
          userId: userA.id,
          entryDate: now,
          mood: 'GOOD',
          title: 'Energized morning',
          content: 'Slept well and hydrated early.',
        },
      }),
    ]);

    // -------------------------------------------------------------
    // 4. Verify Complete Integrated Dashboard Overview
    // -------------------------------------------------------------
    const fullOverviewRes = await fetch(`${baseUrl}/api/dashboard/overview?timezone=UTC`, {
      headers: { Cookie: cookieA },
    });
    const fullOverview = await fullOverviewRes.json();
    assert(
      fullOverviewRes.status === 200 &&
        fullOverview.measurements?.WEIGHT?.latest?.value === 71.4 &&
        fullOverview.measurements?.BLOOD_PRESSURE?.latest?.systolic === 118 &&
        fullOverview.nutrition?.todayCalories === 320 &&
        fullOverview.nutrition?.todayProtein === 12.5 &&
        fullOverview.hydration?.todayPlainWaterMl === 500 &&
        fullOverview.hydration?.todayOtherBeverageMl === 250 &&
        fullOverview.sleep?.durationMinutes === 480 &&
        Array.isArray(fullOverview.recentActivity) &&
        fullOverview.recentActivity.length >= 5,
      '3. Overview returns real integrated measurements, nutrition, hydration, sleep, and recentActivity'
    );

    // -------------------------------------------------------------
    // 5. Verify Dashboard Analytics (7d, custom range, timezone)
    // -------------------------------------------------------------
    const analyticsRes = await fetch(
      `${baseUrl}/api/dashboard/analytics?range=7d&timezone=Asia/Kolkata`,
      { headers: { Cookie: cookieA } }
    );
    const analyticsJson = await analyticsRes.json();
    assert(
      analyticsRes.status === 200 &&
        analyticsRes.headers.get('cache-control') === 'no-store' &&
        analyticsJson.timezone === 'Asia/Kolkata' &&
        Array.isArray(analyticsJson.timeSeries) &&
        analyticsJson.timeSeries.length === 7 &&
        analyticsJson.stats?.latestWeight === 71.4 &&
        analyticsJson.stats?.totalMealsLogged === 1,
      '4. Analytics returns 7d timezone-aware timeSeries and stats'
    );

    const todayDateStr = todayIso.split('T')[0];
    const customRes = await fetch(
      `${baseUrl}/api/dashboard/analytics?range=custom&from=${todayDateStr}&to=${todayDateStr}`,
      { headers: { Cookie: cookieA } }
    );
    const customJson = await customRes.json();
    assert(
      customRes.status === 200 && customJson.timeSeries?.length === 1,
      '4. Analytics supports custom date range filtering'
    );

    // -------------------------------------------------------------
    // 6. Verify Recent Activity Ordering, Filter & Pagination
    // -------------------------------------------------------------
    const actRes = await fetch(
      `${baseUrl}/api/dashboard/recent-activity?type=ALL&page=1&limit=4`,
      { headers: { Cookie: cookieA } }
    );
    const actJson = await actRes.json();
    const sortedOk =
      actJson.items?.length === 4 &&
      new Date(actJson.items[0].timestamp) >= new Date(actJson.items[1].timestamp);
    assert(
      actRes.status === 200 &&
        actRes.headers.get('cache-control') === 'no-store' &&
        sortedOk &&
        actJson.pagination?.total >= 6,
      '5. Recent activity sorts descending by timestamp and paginates accurately'
    );

    const filterActRes = await fetch(
      `${baseUrl}/api/dashboard/recent-activity?type=MEASUREMENT`,
      { headers: { Cookie: cookieA } }
    );
    const filterActJson = await filterActRes.json();
    assert(
      filterActRes.status === 200 &&
        filterActJson.items?.length === 2 &&
        filterActJson.items.every((i) => i.type === 'MEASUREMENT'),
      '5. Recent activity filters by activity type accurately'
    );

    // -------------------------------------------------------------
    // 7. Cross-User Isolation (User B sees empty dashboard)
    // -------------------------------------------------------------
    const [bOverviewRes, bActivityRes, bAnalyticsRes] = await Promise.all([
      fetch(`${baseUrl}/api/dashboard/overview`, { headers: { Cookie: cookieB } }),
      fetch(`${baseUrl}/api/dashboard/recent-activity`, { headers: { Cookie: cookieB } }),
      fetch(`${baseUrl}/api/dashboard/analytics?range=7d`, { headers: { Cookie: cookieB } }),
    ]);
    const [bOverview, bActivity, bAnalytics] = await Promise.all([
      bOverviewRes.json(),
      bActivityRes.json(),
      bAnalyticsRes.json(),
    ]);
    assert(
      bOverview.measurements?.WEIGHT?.latest === null &&
        bOverview.nutrition?.todayCalories === 0 &&
        bOverview.hydration?.todayPlainWaterMl === 0 &&
        bOverview.sleep === null &&
        bActivity.items?.length === 0 &&
        bAnalytics.stats?.totalMealsLogged === 0,
      '6. Security: User B cannot see any of User A dashboard overview, analytics, or recent activity'
    );

    console.log('================================================================');
    console.log(`Phase 6 Dashboard QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Dashboard test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runDashboardTests();
