/**
 * Phase 5 Automated QA & Security Test Suite: Sleep Tracking Module
 * Tests duration calculation, midnight/multi-day/overlap edge cases, Zod validation,
 * HTTP API endpoints, sleep goals, dashboard integration, and cross-user isolation.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  calculateSleepDurationMinutes,
  computeNonOverlappingSleepMinutes,
  calculateSleepGoalProgress,
  computeAverageSleepQuality,
  formatDateKeyInTimezone,
} from '../src/lib/sleepCalc.js';
import { sleepRecordSchema } from '../src/lib/validations.js';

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

async function runSleepTests() {
  console.log('================================================================');
  console.log('Phase 5 QA: Sleep Calculation, Analytics, API, Goals & Security');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    // -------------------------------------------------------------
    // 1. Calculation & Edge Case Unit Tests
    // -------------------------------------------------------------
    const eightHr = calculateSleepDurationMinutes('2026-12-01T23:00:00.000Z', '2026-12-02T07:00:00.000Z');
    assert(eightHr === 480, '1. Calculates 8-hour sleep crossing midnight accurately (480 mins)');

    const multiDay = calculateSleepDurationMinutes('2026-12-01T22:00:00.000Z', '2026-12-03T06:00:00.000Z');
    assert(multiDay === 1920, '1. Handles sleep crossing multiple calendar dates (1920 mins)');

    let negRejected = false;
    try {
      calculateSleepDurationMinutes('2026-12-02T07:00:00.000Z', '2026-12-02T05:00:00.000Z');
    } catch {
      negRejected = true;
    }
    assert(negRejected, '1. Rejects session ending before it starts (negative duration)');

    let missingWakeRejected = false;
    try {
      calculateSleepDurationMinutes('2026-12-01T23:00:00.000Z', null);
    } catch {
      missingWakeRejected = true;
    }
    assert(missingWakeRejected, '1. Rejects missing wake-up timestamp');

    let invalidTsRejected = false;
    try {
      calculateSleepDurationMinutes('not-a-timestamp', '2026-12-02T07:00:00.000Z');
    } catch {
      invalidTsRejected = true;
    }
    assert(invalidTsRejected, '1. Rejects invalid timestamp');

    // Non-overlapping interval aggregation
    const mergedMins = computeNonOverlappingSleepMinutes([
      { bedtime: '2026-12-01T23:00:00.000Z', wakeTime: '2026-12-02T07:00:00.000Z' }, // 480 mins
      { bedtime: '2026-12-02T05:00:00.000Z', wakeTime: '2026-12-02T08:00:00.000Z' }, // overlaps 2h, adds 1h
    ]);
    assert(mergedMins === 540, '1. Non-overlapping aggregator avoids double counting (540 mins)');

    assert(calculateSleepGoalProgress(480, 480) === 100, '1. Sleep goal progress calculates 100%');
    assert(calculateSleepGoalProgress(240, 0) === null, '1. Sleep goal progress safely handles zero target');

    const avgQ = computeAverageSleepQuality([{ quality: 'EXCELLENT' }, { quality: 'GOOD' }]);
    assert(avgQ.averageScore === 4.5 && avgQ.averageLabel === 'EXCELLENT', '1. Average sleep quality aggregates accurately');

    const tzDay = formatDateKeyInTimezone('2026-12-01T20:00:00.000Z', 'Asia/Kolkata');
    assert(tzDay === '2026-12-02', '1. Timezone grouping handles midnight boundary');

    assert(
      !sleepRecordSchema.safeParse({
        sleepStart: '2026-12-01T23:00:00.000Z',
        sleepEnd: '2026-12-02T07:00:00.000Z',
        sleepQuality: 'INVALID_QUALITY',
      }).success,
      '1. Zod rejects invalid sleep quality'
    );
    assert(
      !sleepRecordSchema.safeParse({
        sleepStart: '2026-12-01T23:00:00.000Z',
        sleepEnd: '2026-12-02T07:00:00.000Z',
        sleepQuality: 'GOOD',
        awakenings: -2,
      }).success,
      '1. Zod rejects negative awakenings'
    );

    // -------------------------------------------------------------
    // 2. Setup Two Isolated Users
    // -------------------------------------------------------------
    const passwordHash = await bcrypt.hash('SleepTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `sleep_a_${ts}@healthplatform.org`, passwordHash, name: 'Sleep User A' },
    });
    userB = await prisma.user.create({
      data: { email: `sleep_b_${ts}@healthplatform.org`, passwordHash, name: 'Sleep User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    // -------------------------------------------------------------
    // 3. Authentication & Header Checks
    // -------------------------------------------------------------
    const unauthGet = await fetch(`${baseUrl}/api/journey/sleep`);
    assert(unauthGet.status === 401, '2. Unauthenticated GET /api/journey/sleep returns 401');

    const unauthGoal = await fetch(`${baseUrl}/api/journey/sleep/goals`);
    assert(unauthGoal.status === 401, '2. Unauthenticated GET /api/journey/sleep/goals returns 401');

    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'SleepTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '2. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'SleepTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '2. User B authenticated');

    // -------------------------------------------------------------
    // 4. Sleep CRUD, Overlap Rejection, Naps & Goals
    // -------------------------------------------------------------
    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const nightRes = await fetch(`${baseUrl}/api/journey/sleep`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        userId: userB.id, // Attempted spoofing
        sleepStart: `${yesterday}T23:00:00.000Z`,
        sleepEnd: `${todayStr}T07:00:00.000Z`,
        sleepQuality: 'GOOD',
        awakenings: 1,
        recordType: 'NIGHT_SLEEP',
        notes: 'Slept comfortably',
      }),
    });
    const nightJson = await nightRes.json();
    assert(
      nightRes.status === 201 &&
        nightJson.record?.userId === userA.id &&
        nightJson.record?.durationMinutes === 480 &&
        nightJson.record?.isNap === false &&
        nightRes.headers.get('cache-control') === 'no-store',
      '3. POST creates NIGHT_SLEEP (480 mins) under session userId with Cache-Control: no-store'
    );
    const nightId = nightJson.record.id;

    // Duplicate / overlapping session rejected
    const dupRes = await fetch(`${baseUrl}/api/journey/sleep`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        sleepStart: `${todayStr}T01:00:00.000Z`,
        sleepEnd: `${todayStr}T06:00:00.000Z`,
        sleepQuality: 'FAIR',
        recordType: 'NIGHT_SLEEP',
      }),
    });
    assert(dupRes.status === 400, '3. Rejects overlapping/duplicate sleep session with 400');

    // Separate daytime nap
    const napRes = await fetch(`${baseUrl}/api/journey/sleep`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        sleepStart: `${todayStr}T13:30:00.000Z`,
        sleepEnd: `${todayStr}T14:15:00.000Z`,
        sleepQuality: 'EXCELLENT',
        awakenings: 0,
        recordType: 'NAP',
        notes: 'Afternoon power nap',
      }),
    });
    const napJson = await napRes.json();
    assert(
      napRes.status === 201 && napJson.record?.durationMinutes === 45 && napJson.record?.isNap === true,
      '3. POST creates separate NAP record (45 mins)'
    );
    const napId = napJson.record.id;

    // Goals API
    const setGoalRes = await fetch(`${baseUrl}/api/journey/sleep/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ targetMinutes: 450, notes: '7.5h target' }),
    });
    const setGoalJson = await setGoalRes.json();
    assert(
      setGoalRes.status === 200 && setGoalJson.goal?.targetMinutes === 450,
      '3. POST /api/journey/sleep/goals updates targetMinutes to 450'
    );

    // Filter by recordType=NAP
    const napFilterRes = await fetch(`${baseUrl}/api/journey/sleep?recordType=NAP`, {
      headers: { Cookie: cookieA },
    });
    const napFilterJson = await napFilterRes.json();
    assert(
      napFilterRes.status === 200 &&
        napFilterJson.records?.length === 1 &&
        napFilterJson.records[0].id === napId,
      '4. GET filters by recordType=NAP accurately'
    );

    // PATCH recalculates duration on server
    const patchRes = await fetch(`${baseUrl}/api/journey/sleep/${napId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        sleepEnd: `${todayStr}T14:30:00.000Z`,
        notes: 'Extended nap',
      }),
    });
    const patchJson = await patchRes.json();
    assert(
      patchRes.status === 200 && patchJson.record?.durationMinutes === 60,
      '4. PATCH recalculates duration on server (60 mins)'
    );

    // -------------------------------------------------------------
    // 5. Cross-User Isolation (IDOR Prevention)
    // -------------------------------------------------------------
    const bRead = await fetch(`${baseUrl}/api/journey/sleep/${nightId}`, { headers: { Cookie: cookieB } });
    assert(bRead.status === 404, '5. Security: User B cannot read User A sleep record (404)');

    const bPatch = await fetch(`${baseUrl}/api/journey/sleep/${nightId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ notes: 'Hacked' }),
    });
    assert(bPatch.status === 404, '5. Security: User B cannot PATCH User A sleep record (404)');

    const bDelete = await fetch(`${baseUrl}/api/journey/sleep/${nightId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    assert(bDelete.status === 404, '5. Security: User B cannot DELETE User A sleep record (404)');

    // -------------------------------------------------------------
    // 6. Dashboard Integration & Cleanup
    // -------------------------------------------------------------
    const overviewRes = await fetch(`${baseUrl}/api/dashboard/overview`, { headers: { Cookie: cookieA } });
    const overviewJson = await overviewRes.json();
    assert(
      overviewRes.status === 200 &&
        overviewJson.overview?.sleep?.goalMinutes === 450 &&
        overviewJson.overview?.sleep?.averageMinutes > 0 &&
        Array.isArray(overviewJson.overview?.sleep?.recentSessions) &&
        overviewJson.overview?.sleep?.recentSessions.length === 2,
      '6. GET /api/dashboard/overview returns real sleep summary, goalMinutes, and recentSessions'
    );

    const delNight = await fetch(`${baseUrl}/api/journey/sleep/${nightId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(delNight.status === 200, '6. Owner deletes sleep record');

    await fetch(`${baseUrl}/api/journey/sleep/${napId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });

    console.log('================================================================');
    console.log(`Phase 5 Sleep QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Sleep test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runSleepTests();
