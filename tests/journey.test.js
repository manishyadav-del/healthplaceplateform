/**
 * Phase 7 Automated QA & Security Test Suite:
 * Health Journey, Symptoms, Medications, Timeline, Appointments, Journal, Document Vault, Reports & Goals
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

async function runJourneyTests() {
  console.log('================================================================');
  console.log('Phase 7 QA: Health Journey, Timeline, Vault, Reports & Security');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    const passwordHash = await bcrypt.hash('JourneyTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `journey_a_${ts}@healthplatform.org`, passwordHash, name: 'Journey User A' },
    });
    userB = await prisma.user.create({
      data: { email: `journey_b_${ts}@healthplatform.org`, passwordHash, name: 'Journey User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'JourneyTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '1. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'JourneyTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '1. User B authenticated');

    // -------------------------------------------------------------
    // 1. Symptom Tracking CRUD, Validation & Cross-User Isolation
    // -------------------------------------------------------------
    const badSymptom = await fetch(`${baseUrl}/api/journey/symptoms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ name: 'Headache', severity: 'INVALID_SEV', onsetDate: new Date().toISOString() }),
    });
    assert(badSymptom.status === 400, '2. Symptom API rejects invalid severity');

    const symRes = await fetch(`${baseUrl}/api/journey/symptoms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        name: 'Mild Tension Headache',
        severity: 'MILD',
        severityScore: 4,
        bodyLocation: 'Temples',
        onsetDate: new Date().toISOString(),
        triggers: 'Screen glare',
        status: 'ACTIVE',
      }),
    });
    const symJson = await symRes.json();
    assert(symRes.status === 201 && symJson.symptom?.visibility === 'PRIVATE', '2. Symptom created as PRIVATE');
    const symId = symJson.symptom.id;

    const bSymRead = await fetch(`${baseUrl}/api/journey/symptoms/${symId}`, { headers: { Cookie: cookieB } });
    assert(bSymRead.status === 404, '2. Security: User B cannot read User A symptom (404)');

    const aSymPatch = await fetch(`${baseUrl}/api/journey/symptoms/${symId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ status: 'IMPROVING', severityScore: 2 }),
    });
    const aSymPatchJson = await aSymPatch.json();
    assert(aSymPatch.status === 200 && aSymPatchJson.symptom?.status === 'IMPROVING', '2. Owner PATCHes symptom status');

    // -------------------------------------------------------------
    // 2. Medication CRUD, Scheduled Dose Logs & Adherence
    // -------------------------------------------------------------
    const medRes = await fetch(`${baseUrl}/api/journey/medicines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        name: 'Vitamin D3',
        purpose: 'Daily supplement',
        dosage: '2000 IU',
        frequency: 'Once daily',
        startDate: new Date().toISOString(),
      }),
    });
    const medJson = await medRes.json();
    assert(medRes.status === 201, '3. Medication created');
    const medId = medJson.medicine.id;

    const bMedPatch = await fetch(`${baseUrl}/api/journey/medicines/${medId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ dosage: '5000 IU' }),
    });
    assert(bMedPatch.status === 404, '3. Security: User B cannot modify User A medication (404)');

    const todayStr = new Date().toISOString().split('T')[0];
    const log1 = await fetch(`${baseUrl}/api/journey/medication-logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        medicineId: medId,
        scheduledDate: todayStr,
        scheduledTime: '08:00',
        status: 'TAKEN',
      }),
    });
    assert(log1.status === 200 || log1.status === 201, '3. Medication dose logged as TAKEN');

    // Upsert same slot prevents duplicate rows
    await fetch(`${baseUrl}/api/journey/medication-logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        medicineId: medId,
        scheduledDate: todayStr,
        scheduledTime: '08:00',
        status: 'SKIPPED',
      }),
    });
    const logsCheck = await fetch(`${baseUrl}/api/journey/medication-logs?medicineId=${medId}`, {
      headers: { Cookie: cookieA },
    });
    const logsCheckJson = await logsCheck.json();
    assert(
      logsCheck.status === 200 &&
        logsCheckJson.logs?.length === 1 &&
        logsCheckJson.logs[0].status === 'SKIPPED',
      '3. Duplicate scheduled-dose slot prevented (single row updated cleanly)'
    );

    // -------------------------------------------------------------
    // 3. Appointments, Journal & Goals
    // -------------------------------------------------------------
    const appBRes = await fetch(`${baseUrl}/api/journey/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({
        doctorName: 'Dr. B Private',
        clinicOrHospital: 'West Clinic',
        appointmentDate: new Date().toISOString(),
        appointmentTime: '11:00 AM',
        reason: 'Checkup',
      }),
    });
    const appBJson = await appBRes.json();
    const appBId = appBJson.appointment.id;

    const jourRes = await fetch(`${baseUrl}/api/journey/journal`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        entryDate: new Date().toISOString(),
        mood: 'GOOD',
        title: 'Calm evening',
        content: 'Completed stretching routine.',
      }),
    });
    assert(jourRes.status === 201, '4. Journal entry created');

    const goalRes = await fetch(`${baseUrl}/api/journey/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        title: 'Walk 8000 steps daily',
        category: 'FITNESS',
        progress: 50,
      }),
    });
    assert(goalRes.status === 201, '4. Health goal created');

    // -------------------------------------------------------------
    // 4. Unified Timeline (Sorting, Pagination & Source Deletion Sync)
    // -------------------------------------------------------------
    const tlRes = await fetch(`${baseUrl}/api/journey/timeline?type=all&sortOrder=asc&page=1&limit=10`, {
      headers: { Cookie: cookieA },
    });
    const tlJson = await tlRes.json();
    assert(
      tlRes.status === 200 &&
        tlJson.timeline?.some((e) => e.id === symId) &&
        tlJson.pagination?.total >= 4,
      '5. Timeline aggregates derived events with pagination and sortOrder'
    );

    // Delete source symptom and verify it disappears from derived timeline
    const delSym = await fetch(`${baseUrl}/api/journey/symptoms/${symId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(delSym.status === 200, '5. Owner deletes symptom');

    const tlAfterDel = await fetch(`${baseUrl}/api/journey/timeline?type=symptom`, {
      headers: { Cookie: cookieA },
    });
    const tlAfterDelJson = await tlAfterDel.json();
    assert(
      !tlAfterDelJson.timeline?.some((e) => e.id === symId),
      '5. Deleting source symptom immediately reflects in derived timeline'
    );

    // -------------------------------------------------------------
    // 5. Medical Document Vault (IDOR on appointmentId + Streaming)
    // -------------------------------------------------------------
    const fdBadApp = new FormData();
    fdBadApp.append('title', 'Attempted Cross-User Appointment Link');
    fdBadApp.append('category', 'LAB_REPORT');
    fdBadApp.append('appointmentId', appBId);
    fdBadApp.append('file', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'test.pdf');

    const badDocRes = await fetch(`${baseUrl}/api/journey/documents`, {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: fdBadApp,
    });
    assert(badDocRes.status === 404, '6. Security: Document upload rejects linking another user appointmentId (404)');

    const fdGood = new FormData();
    fdGood.append('title', 'Routine Lab Panel');
    fdGood.append('category', 'LAB_REPORT');
    fdGood.append('tags', 'blood,annual');
    fdGood.append('file', new Blob(['%PDF-1.4 test content'], { type: 'application/pdf' }), 'panel.pdf');

    const docRes = await fetch(`${baseUrl}/api/journey/documents`, {
      method: 'POST',
      headers: { Cookie: cookieA },
      body: fdGood,
    });
    const docJson = await docRes.json();
    assert(docRes.status === 201 && docJson.document?.id, '6. Document uploaded to private vault');
    const docId = docJson.document.id;

    const aDl = await fetch(`${baseUrl}/api/journey/documents/${docId}/download`, {
      headers: { Cookie: cookieA },
    });
    assert(
      aDl.status === 200 && aDl.headers.get('cache-control')?.includes('no-store'),
      '6. Owner streams document with private no-store headers'
    );

    const bDl = await fetch(`${baseUrl}/api/journey/documents/${docId}/download`, {
      headers: { Cookie: cookieB },
    });
    assert(bDl.status === 403, '6. Security: User B blocked from downloading User A document (403)');

    // Clean up uploaded file
    await fetch(`${baseUrl}/api/journey/documents/${docId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });

    // -------------------------------------------------------------
    // 6. Health Reports & IDOR Prevention
    // -------------------------------------------------------------
    const repRes = await fetch(`${baseUrl}/api/journey/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        title: 'Phase 7 Summary Report',
        dateFrom: todayStr,
        dateTo: todayStr,
        includedSections: ['measurements', 'symptoms', 'medicines', 'nutrition', 'water', 'sleep'],
        format: 'JSON',
      }),
    });
    const repJson = await repRes.json();
    assert(
      repRes.ok &&
        repJson.data?.disclaimer?.includes('not constitute a certified medical diagnosis'),
      '7. Health report generated with non-diagnostic disclaimer'
    );
    const repId = repJson.report.id;

    const bRep = await fetch(`${baseUrl}/api/journey/reports/${repId}`, { headers: { Cookie: cookieB } });
    assert(bRep.status === 404, '7. Security: User B cannot access User A report (404)');

    const aRepDel = await fetch(`${baseUrl}/api/journey/reports/${repId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(aRepDel.status === 200, '7. Owner deletes report');

    console.log('================================================================');
    console.log(`Phase 7 Journey QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Journey test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runJourneyTests();
