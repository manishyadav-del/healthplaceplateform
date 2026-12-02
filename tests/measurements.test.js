/**
 * Phase 2 Automated QA & Security Test Suite: Health Measurement Module
 * Tests Zod validation, HTTP API endpoints, authentication, IDOR isolation,
 * server-side pagination, dashboard integration, and Cache-Control headers.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  measurementSchema,
  measurementQuerySchema,
  validateMeasurementIntegrity,
} from '../src/lib/validations.js';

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

async function runMeasurementTests() {
  console.log('================================================================');
  console.log('Phase 2 QA: Health Measurement Validation, API & Security');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    // -------------------------------------------------------------
    // 1. Zod Input & Integrity Validation Tests
    // -------------------------------------------------------------
    const validWeight = measurementSchema.safeParse({
      type: 'WEIGHT',
      value: 71.5,
      unit: 'kg',
      recordedAt: '2026-12-01T09:00:00.000Z',
      notes: 'Morning weigh-in',
    });
    assert(validWeight.success, '1. Valid weight measurement passes Zod validation');

    const validBP = measurementSchema.safeParse({
      type: 'BLOOD_PRESSURE',
      value: 120,
      secondaryValue: 80,
      unit: 'mmHg',
      recordedAt: '2026-12-01T09:05:00.000Z',
      context: 'resting',
    });
    assert(validBP.success, '1. Valid blood pressure with secondaryValue passes Zod validation');

    const invalidType = measurementSchema.safeParse({
      type: 'CHOLESTEROL',
      value: 190,
      unit: 'mg/dL',
      recordedAt: '2026-12-01T09:00:00.000Z',
    });
    assert(!invalidType.success, '1. Rejects unsupported measurement type');

    const invalidUnit = measurementSchema.safeParse({
      type: 'SPO2',
      value: 98,
      unit: 'kg',
      recordedAt: '2026-12-01T09:00:00.000Z',
    });
    assert(!invalidUnit.success, '1. Rejects invalid unit for measurement type');

    const invalidNumeric = measurementSchema.safeParse({
      type: 'WEIGHT',
      value: 'not-a-number',
      unit: 'kg',
      recordedAt: '2026-12-01T09:00:00.000Z',
    });
    assert(!invalidNumeric.success, '1. Rejects non-numeric value without silent conversion');

    const invalidRangeBP = measurementSchema.safeParse({
      type: 'BLOOD_PRESSURE',
      value: 75,
      secondaryValue: 120,
      unit: 'mmHg',
      recordedAt: '2026-12-01T09:00:00.000Z',
    });
    assert(!invalidRangeBP.success, '1. Rejects blood pressure where systolic <= diastolic');

    const invalidDate = measurementSchema.safeParse({
      type: 'HEART_RATE',
      value: 72,
      unit: 'BPM',
      recordedAt: 'not-a-valid-date',
    });
    assert(!invalidDate.success, '1. Rejects malformed recordedAt date string');

    const invalidQuery = measurementQuerySchema.safeParse({
      type: 'INVALID_TYPE',
      page: '0',
    });
    assert(!invalidQuery.success, '1. Rejects invalid query parameters');

    const partialErr = validateMeasurementIntegrity({ value: 200, unit: '%' }, 'SPO2');
    assert(partialErr !== null, '1. Partial update integrity validation rejects out-of-range SpO2');

    // -------------------------------------------------------------
    // 2. Setup Two Isolated Users in PostgreSQL
    // -------------------------------------------------------------
    const passwordHash = await bcrypt.hash('MeasurementTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `meas_a_${ts}@healthplatform.org`, passwordHash, name: 'Patient A' },
    });
    userB = await prisma.user.create({
      data: { email: `meas_b_${ts}@healthplatform.org`, passwordHash, name: 'Patient B' },
    });

    // -------------------------------------------------------------
    // 3. HTTP End-to-End API & Security Tests
    // -------------------------------------------------------------
    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    // 3a. Unauthenticated requests return 401
    const unauthGet = await fetch(`${baseUrl}/api/journey/measurements`);
    assert(unauthGet.status === 401, '2. Unauthenticated GET /api/journey/measurements returns 401');

    const unauthPost = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'WEIGHT', value: 70, unit: 'kg', recordedAt: new Date().toISOString() }),
    });
    assert(unauthPost.status === 401, '2. Unauthenticated POST /api/journey/measurements returns 401');

    // Login as User A and User B
    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'MeasurementTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '2. User A authenticated via login API');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'MeasurementTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '2. User B authenticated via login API');

    // 3b. Create valid weight & BP records + reject invalid API payloads
    const badTypeRes = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ type: 'INVALID', value: 10, unit: 'kg', recordedAt: '2026-12-01T09:00:00.000Z' }),
    });
    assert(badTypeRes.status === 400, '3. API rejects invalid measurement type with 400');

    const badDateRes = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ type: 'WEIGHT', value: 70, unit: 'kg', recordedAt: 'bad-date' }),
    });
    assert(badDateRes.status === 400, '3. API rejects malformed date with 400');

    const w1Res = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        userId: userB.id, // Attempted spoofing
        type: 'WEIGHT',
        value: 73.0,
        unit: 'kg',
        recordedAt: '2026-11-20T08:00:00.000Z',
        notes: 'Baseline weight',
      }),
    });
    const w1Json = await w1Res.json();
    assert(
      w1Res.status === 201 &&
        w1Json.measurement?.userId === userA.id &&
        w1Res.headers.get('cache-control') === 'no-store',
      '3. POST creates weight under session userId (ignores spoofed userId) with Cache-Control: no-store'
    );

    const w2Res = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        type: 'WEIGHT',
        value: 72.2,
        unit: 'kg',
        recordedAt: '2026-11-25T08:00:00.000Z',
        notes: 'Follow-up weight',
      }),
    });
    assert(w2Res.status === 201, '3. POST creates second weight record');

    const bpRes = await fetch(`${baseUrl}/api/journey/measurements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        type: 'BLOOD_PRESSURE',
        value: 122,
        secondaryValue: 78,
        unit: 'mmHg',
        context: 'resting',
        recordedAt: '2026-12-01T08:00:00.000Z',
      }),
    });
    const bpJson = await bpRes.json();
    assert(
      bpRes.status === 201 &&
        bpJson.measurement?.secondaryValue === 78 &&
        bpJson.measurement?.diastolic === 78,
      '3. POST creates blood pressure record with synced secondaryValue and diastolic'
    );

    const bpId = bpJson.measurement.id;

    // 3c. Pagination, filtering, date range, and latest retrieval
    const pagedRes = await fetch(
      `${baseUrl}/api/journey/measurements?type=WEIGHT&page=1&limit=1&sortOrder=desc&summary=true`,
      { headers: { Cookie: cookieA } }
    );
    const pagedJson = await pagedRes.json();
    assert(
      pagedRes.status === 200 &&
        pagedJson.measurements?.length === 1 &&
        pagedJson.measurements[0].value === 72.2 &&
        pagedJson.pagination?.total === 2 &&
        pagedJson.pagination?.totalPages === 2 &&
        pagedJson.summary?.byType?.WEIGHT?.previous?.value === 73.0,
      '4. GET supports type filter, server-side pagination, sorting, and previous-value summary'
    );

    const rangeRes = await fetch(
      `${baseUrl}/api/journey/measurements?from=2026-11-24T00:00:00.000Z&to=2026-11-26T23:59:59.000Z`,
      { headers: { Cookie: cookieA } }
    );
    const rangeJson = await rangeRes.json();
    assert(
      rangeRes.status === 200 && rangeJson.measurements?.length === 1 && rangeJson.measurements[0].value === 72.2,
      '4. GET supports date range filtering [from, to]'
    );

    // 3d. Cross-user isolation (IDOR prevention)
    const bReadA = await fetch(`${baseUrl}/api/journey/measurements/${bpId}`, {
      headers: { Cookie: cookieB },
    });
    assert(bReadA.status === 404, '5. Security: User B cannot read User A measurement (404)');

    const bPatchA = await fetch(`${baseUrl}/api/journey/measurements/${bpId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ notes: 'Tampered' }),
    });
    assert(bPatchA.status === 404, '5. Security: User B cannot PATCH User A measurement (404)');

    const bDeleteA = await fetch(`${baseUrl}/api/journey/measurements/${bpId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    assert(bDeleteA.status === 404, '5. Security: User B cannot DELETE User A measurement (404)');

    const invalidIdRes = await fetch(`${baseUrl}/api/journey/measurements/nonexistent-id-999`, {
      headers: { Cookie: cookieA },
    });
    assert(invalidIdRes.status === 404, '5. Security: Non-existent ID handled safely with 404');

    // 3e. Owner PATCH & DELETE
    const aPatch = await fetch(`${baseUrl}/api/journey/measurements/${bpId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ value: 118, secondaryValue: 76, notes: 'Updated via PATCH' }),
    });
    const aPatchJson = await aPatch.json();
    assert(
      aPatch.status === 200 &&
        aPatchJson.measurement?.value === 118 &&
        aPatchJson.measurement?.secondaryValue === 76,
      '6. Owner can PATCH own measurement record'
    );

    // 3f. Dashboard overview integration
    const overviewRes = await fetch(`${baseUrl}/api/dashboard/overview`, {
      headers: { Cookie: cookieA },
    });
    const overviewJson = await overviewRes.json();
    assert(
      overviewRes.status === 200 &&
        overviewJson.measurementSummary?.totalCount === 3 &&
        overviewJson.measurementSummary?.byType?.WEIGHT?.latest?.value === 72.2 &&
        overviewJson.measurementSummary?.byType?.WEIGHT?.previous?.value === 73.0,
      '7. GET /api/dashboard/overview returns real measurementSummary with latest, previous, and counts'
    );

    const aDelete = await fetch(`${baseUrl}/api/journey/measurements/${bpId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(aDelete.status === 200, '6. Owner can DELETE own measurement record');

    console.log('================================================================');
    console.log(`Phase 2 Measurement QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Measurement test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runMeasurementTests();
