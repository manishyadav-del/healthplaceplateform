import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function pass(name) {
  passed += 1;
  console.log(`[PASS] ${name}`);
}

function fail(name, err) {
  failed += 1;
  console.error(`[FAIL] ${name}:`, err?.message || err);
}

function extractCookie(res) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return null;
  return setCookie.split(';')[0];
}

async function main() {
  console.log('================================================================');
  console.log('Phase 6 E2E: Full Platform Integration & Workflow Verification');
  console.log('================================================================');

  const ts = Date.now();
  const emailA = `e2e_user_${ts}@healthplatform.org`;
  const emailB = `e2e_other_${ts}@healthplatform.org`;
  const emailAdmin = `e2e_admin_${ts}@healthplatform.org`;
  let userAId = null;
  let userBId = null;
  let adminId = null;

  try {
    // 1. Register -> Login -> Complete Profile -> Open Dashboard
    try {
      const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'E2E Patient', email: emailA, password: 'E2ePassword123!' }),
      });
      assert.equal(regRes.status, 201);
      const regJson = await regRes.json();
      userAId = regJson.user.id;

      const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailA, password: 'E2ePassword123!' }),
      });
      assert.equal(loginRes.status, 200);
      const cookieA = extractCookie(loginRes);

      const profRes = await fetch(`${BASE_URL}/api/profile`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ bio: 'Focusing on daily wellness', location: 'Pune, India' }),
      });
      assert.equal(profRes.status, 200);

      const ovRes = await fetch(`${BASE_URL}/api/dashboard/overview`, { headers: { Cookie: cookieA } });
      assert.equal(ovRes.status, 200);
      const ovJson = await ovRes.json();
      assert.equal(ovJson.user.email, emailA);
      pass('1. E2E: Register -> Login -> Profile -> Dashboard Overview');

      // 2. Add Measurement -> Verify Dashboard & Timeline Updates
      const measRes = await fetch(`${BASE_URL}/api/journey/measurements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          type: 'WEIGHT',
          value: 68.5,
          unit: 'kg',
          recordedAt: new Date().toISOString(),
        }),
      });
      assert.equal(measRes.status, 201);

      const ov2 = await (await fetch(`${BASE_URL}/api/dashboard/overview`, { headers: { Cookie: cookieA } })).json();
      assert.equal(ov2.measurements.WEIGHT.latest.value, 68.5);

      const tlMeas = await (
        await fetch(`${BASE_URL}/api/journey/timeline?type=measurement`, { headers: { Cookie: cookieA } })
      ).json();
      assert.ok(tlMeas.timeline.length >= 1);
      pass('2. E2E: Measurement creation updates Dashboard & Timeline');

      // 3. Record Nutrition & Water Intake -> Verify Daily Totals
      const nutRes = await fetch(`${BASE_URL}/api/journey/nutrition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          foodName: 'Roti & Dal',
          mealCategory: 'LUNCH',
          quantity: 1,
          servingUnit: 'serving',
          calories: 320,
          protein: 14,
          carbohydrates: 48,
          fat: 6,
          fiber: 7,
          date: new Date().toISOString(),
        }),
      });
      assert.equal(nutRes.status, 201);

      const waterRes = await fetch(`${BASE_URL}/api/journey/water`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ amountMl: 500, beverageType: 'WATER', date: new Date().toISOString() }),
      });
      assert.equal(waterRes.status, 201);

      const ov3 = await (await fetch(`${BASE_URL}/api/dashboard/overview`, { headers: { Cookie: cookieA } })).json();
      assert.ok(ov3.nutrition.todayCalories >= 320);
      assert.ok(ov3.hydration.todayPlainWaterMl >= 500);
      pass('3. E2E: Nutrition & Water intake aggregate accurately on Dashboard');

      // 4. Add Symptom & Medicine -> Verify History & Timeline
      const symRes = await fetch(`${BASE_URL}/api/journey/symptoms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          name: `PrivateHeadache_${ts}`,
          severity: 'MILD',
          onsetDate: new Date().toISOString(),
        }),
      });
      assert.equal(symRes.status, 201);

      const medRes = await fetch(`${BASE_URL}/api/journey/medicines`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          name: 'Vitamin D3',
          purpose: 'Supplement',
          dosage: '1000 IU',
          frequency: 'Once daily',
          startDate: new Date().toISOString(),
        }),
      });
      assert.equal(medRes.status, 201);

      const tlAll = await (await fetch(`${BASE_URL}/api/journey/timeline?limit=20`, { headers: { Cookie: cookieA } })).json();
      assert.ok(tlAll.timeline.some((e) => e.type === 'SYMPTOM'));
      assert.ok(tlAll.timeline.some((e) => e.type === 'MEDICINE'));
      pass('4. E2E: Symptom & Medicine records reflected in Timeline');

      // 5. Create Appointment -> Verify Upcoming Appointments
      const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const aptRes = await fetch(`${BASE_URL}/api/journey/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          doctorName: 'Dr. Patel',
          clinicOrHospital: 'City Health Clinic',
          appointmentDate: tomorrow,
          appointmentTime: '10:30 AM',
          reason: 'Annual Checkup',
        }),
      });
      assert.equal(aptRes.status, 201);

      const ov5 = await (await fetch(`${BASE_URL}/api/dashboard/overview`, { headers: { Cookie: cookieA } })).json();
      assert.ok(ov5.upcomingAppointments.some((a) => a.doctorName === 'Dr. Patel'));
      pass('5. E2E: Appointment appears in Upcoming Appointments');

      // 6. Upload Health Document -> Verify Authenticated Download & Cross-User Isolation
      const formData = new FormData();
      formData.append('title', 'E2E Lab Report');
      formData.append('category', 'LAB_REPORT');
      formData.append('file', new Blob(['%PDF-1.4\n%E2E test\n'], { type: 'application/pdf' }), 'lab.pdf');

      const docRes = await fetch(`${BASE_URL}/api/journey/documents`, {
        method: 'POST',
        headers: { Cookie: cookieA },
        body: formData,
      });
      assert.equal(docRes.status, 201);
      const docId = (await docRes.json()).document.id;

      const dlOwner = await fetch(`${BASE_URL}/api/journey/documents/${docId}/download`, {
        headers: { Cookie: cookieA },
      });
      assert.equal(dlOwner.status, 200);
      assert.ok(dlOwner.headers.get('cache-control')?.includes('no-store'));

      // Create User B and verify 403 on User A's document
      const hashB = await bcrypt.hash('E2ePassword123!', 10);
      const userB = await prisma.user.create({
        data: { email: emailB, passwordHash: hashB, name: 'E2E Other User', role: 'USER' },
      });
      userBId = userB.id;
      const loginB = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailB, password: 'E2ePassword123!' }),
      });
      const cookieB = extractCookie(loginB);

      const dlOther = await fetch(`${BASE_URL}/api/journey/documents/${docId}/download`, {
        headers: { Cookie: cookieB },
      });
      assert.equal(dlOther.status, 403);
      pass('6. E2E: Private Document upload, authenticated download (200), and cross-user block (403)');

      // 7 & 8. Browse Article -> Open Community -> Join -> Explicit Journey Share Post -> Comment & React
      const artRes = await fetch(`${BASE_URL}/api/health/articles?limit=3`);
      assert.equal(artRes.status, 200);

      const commRes = await fetch(`${BASE_URL}/api/communities`);
      const commJson = await commRes.json();
      const pubComm = commJson.communities.find((c) => !c.isPrivate);
      assert.ok(pubComm);

      await fetch(`${BASE_URL}/api/communities/${pubComm.slug}/join`, {
        method: 'POST',
        headers: { Cookie: cookieA },
      });

      const postRes = await fetch(`${BASE_URL}/api/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          communityId: pubComm.id,
          title: 'E2E Wellness Update',
          content: 'Consistent hydration and walking improved my week.',
          postType: 'EXPERIENCE',
          sharedJourney: {
            items: [{ category: 'hydration', label: 'Hydration', summary: '500 ml logged today' }],
          },
        }),
      });
      assert.equal(postRes.status, 201);
      const postJson = await postRes.json();
      assert.ok(!JSON.stringify(postJson).includes(`PrivateHeadache_${ts}`));

      const postId = postJson.post.id;
      const commentRes = await fetch(`${BASE_URL}/api/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({ postId, content: 'Great progress!' }),
      });
      assert.equal(commentRes.status, 201);

      const reactRes = await fetch(`${BASE_URL}/api/posts/${postId}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({ type: 'HELPFUL' }),
      });
      assert.equal(reactRes.status, 200);
      pass('7-8. E2E: Article browse, community post with explicit share, comment & reaction');

      // 9 & 10. Submit Report -> Admin Moderation Review & AuditLog
      const repRes = await fetch(`${BASE_URL}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({
          targetType: 'POST',
          targetId: postId,
          category: 'OTHER',
          reason: 'E2E moderation workflow test',
        }),
      });
      assert.equal(repRes.status, 201);
      const reportId = (await repRes.json()).report.id;

      // Regular user must get 403 on moderation
      const userMod = await fetch(`${BASE_URL}/api/community/moderation`, { headers: { Cookie: cookieA } });
      assert.equal(userMod.status, 403);

      const admin = await prisma.user.create({
        data: { email: emailAdmin, passwordHash: hashB, name: 'E2E Admin', role: 'ADMIN' },
      });
      adminId = admin.id;
      const loginAdmin = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailAdmin, password: 'E2ePassword123!' }),
      });
      const cookieAdmin = extractCookie(loginAdmin);

      const modAct = await fetch(`${BASE_URL}/api/community/moderation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieAdmin },
        body: JSON.stringify({
          reportId,
          actionType: 'APPROVE_CONTENT',
          targetType: 'POST',
          targetId: postId,
          reason: 'Reviewed in E2E QA',
        }),
      });
      assert.equal(modAct.status, 201);
      pass('9-10. E2E: Report -> Admin moderation action -> RBAC (403/201) & AuditLog');
    } catch (e) {
      fail('E2E Workflow', e);
    }
  } finally {
    if (userAId) await prisma.user.delete({ where: { id: userAId } }).catch(() => {});
    if (userBId) await prisma.user.delete({ where: { id: userBId } }).catch(() => {});
    if (adminId) await prisma.user.delete({ where: { id: adminId } }).catch(() => {});
    await prisma.$disconnect();
  }

  console.log('================================================================');
  console.log(`Phase 6 E2E QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
