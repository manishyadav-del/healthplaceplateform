import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { sanitizeSharedJourney, validateCommunityContent } from '../src/lib/community/safety.js';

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
  console.log('Phase 12 QA: Community Growth, Privacy, Messaging & Moderation');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;
  let userC = null;
  let modUser = null;
  let privateComm = null;

  try {
    const hash = await bcrypt.hash('CommTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `comm_a_${ts}@healthplatform.org`, passwordHash: hash, name: 'Comm User A', role: 'USER' },
    });
    userB = await prisma.user.create({
      data: { email: `comm_b_${ts}@healthplatform.org`, passwordHash: hash, name: 'Comm User B', role: 'USER' },
    });
    userC = await prisma.user.create({
      data: { email: `comm_c_${ts}@healthplatform.org`, passwordHash: hash, name: 'Comm User C', role: 'USER' },
    });
    modUser = await prisma.user.create({
      data: { email: `comm_mod_${ts}@healthplatform.org`, passwordHash: hash, name: 'Comm Mod', role: 'MODERATOR' },
    });

    // Private symptom for User A that must NEVER auto-leak
    await prisma.symptom.create({
      data: {
        userId: userA.id,
        name: `PrivateSymptomSecret_${ts}`,
        severity: 'MODERATE',
        onsetDate: new Date(),
        visibility: 'PRIVATE',
      },
    });

    privateComm = await prisma.community.create({
      data: {
        name: `Private Support Circle ${ts}`,
        slug: `private-circle-${ts}`,
        description: 'Private peer circle',
        category: 'General Wellness',
        isPrivate: true,
      },
    });

    const publicComm = await prisma.community.findFirst({ where: { isPrivate: false } });
    assert.ok(publicComm, 'Seeded public community required');

    // 1. Content sanitization & dangerous advice guard
    try {
      const bad = validateCommunityContent('As your doctor, stop taking all your prescribed medications!');
      assert.equal(bad.valid, false);
      const docStrip = sanitizeSharedJourney({
        items: [
          { category: 'documents', label: 'Lab', summary: '/vault/secret.pdf' },
          { category: 'sleep', label: 'Sleep Progress', summary: 'Averaging 7.5 hrs this week' },
        ],
      });
      assert.equal(docStrip.items.length, 1);
      assert.equal(docStrip.items[0].category, 'sleep');
      pass('1. Content safety blocks medical impersonation and strips unauthorized document shares');
    } catch (e) {
      fail('1. Content safety & shared journey sanitization', e);
    }

    const login = async (email) => {
      const r = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'CommTest123!' }),
      });
      assert.equal(r.status, 200);
      return extractCookie(r);
    };

    const cookieA = await login(userA.email);
    const cookieB = await login(userB.email);
    const cookieC = await login(userC.email);
    const cookieMod = await login(modUser.email);

    // 2. Private community membership enforcement & explicit journey sharing
    try {
      const denyRes = await fetch(`${BASE_URL}/api/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          communityId: privateComm.id,
          title: 'Unauthorized private post',
          content: 'Should fail before joining.',
        }),
      });
      assert.equal(denyRes.status, 403);

      // Post to public community without journey sharing -> private symptom must NOT appear
      const pubPostRes = await fetch(`${BASE_URL}/api/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          communityId: publicComm.id,
          title: 'My Hydration Experience',
          content: 'Drinking more water daily helped my afternoon energy.',
          postType: 'EXPERIENCE',
          sharedJourney: {
            items: [{ category: 'hydration', label: 'Hydration Progress', summary: 'Reached 2000ml goal 5 days in a row' }],
          },
        }),
      });
      assert.equal(pubPostRes.status, 201);
      const pubPostJson = await pubPostRes.json();
      assert.ok(!JSON.stringify(pubPostJson).includes(`PrivateSymptomSecret_${ts}`));
      assert.ok(pubPostJson.post.sharedJourneyJson.includes('2000ml'));
      pass('2. Private community posting requires membership (403) and explicit journey sharing never leaks private symptoms');
    } catch (e) {
      fail('2. Private community & explicit sharing', e);
    }

    // 3. Opt-in similar experience matching
    try {
      const offRes = await fetch(`${BASE_URL}/api/community/similar`, { headers: { Cookie: cookieA } });
      const offJson = await offRes.json();
      assert.equal(offJson.enabled, false);

      await fetch(`${BASE_URL}/api/community/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ allowMatching: true, selectedTopics: ['Nutrition', 'Digestive Health'] }),
      });
      await fetch(`${BASE_URL}/api/community/preferences`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({ allowMatching: true, selectedTopics: ['Nutrition'] }),
      });

      const onRes = await fetch(`${BASE_URL}/api/community/similar`, { headers: { Cookie: cookieA } });
      const onJson = await onRes.json();
      assert.equal(onJson.enabled, true);
      assert.ok(onJson.matches.some((m) => m.userId === userB.id));
      pass('3. Similar-experience matching is opt-in and matches on selected topics only');
    } catch (e) {
      fail('3. Opt-in similar matching', e);
    }

    // 4. Private conversation isolation & blocking
    try {
      const convRes = await fetch(`${BASE_URL}/api/community/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ participantIds: [userB.id] }),
      });
      assert.equal(convRes.status, 201);
      const convId = (await convRes.json()).conversation.id;

      const msgRes = await fetch(`${BASE_URL}/api/community/messages/${convId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ content: 'Hello from User A' }),
      });
      assert.equal(msgRes.status, 201);

      // User C (non-participant) must get 404
      const cGet = await fetch(`${BASE_URL}/api/community/messages/${convId}`, {
        headers: { Cookie: cookieC },
      });
      assert.equal(cGet.status, 404);

      // User A blocks User B -> messaging blocked with 403
      const blockRes = await fetch(`${BASE_URL}/api/community/block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({ targetUserId: userB.id }),
      });
      assert.equal(blockRes.status, 201);

      const blockedMsg = await fetch(`${BASE_URL}/api/community/messages/${convId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({ content: 'Should be blocked' }),
      });
      assert.equal(blockedMsg.status, 403);
      pass('4. Private conversation isolation (404) and blocked-user messaging enforcement (403)');
    } catch (e) {
      fail('4. Conversation isolation & blocking', e);
    }

    // 5. Moderator role restrictions, reports, and notifications
    try {
      const userModGet = await fetch(`${BASE_URL}/api/community/moderation`, {
        headers: { Cookie: cookieA },
      });
      assert.equal(userModGet.status, 403);

      const modGet = await fetch(`${BASE_URL}/api/community/moderation`, {
        headers: { Cookie: cookieMod },
      });
      assert.equal(modGet.status, 200);

      const notifGet = await fetch(`${BASE_URL}/api/notifications?page=1&limit=10`, {
        headers: { Cookie: cookieB },
      });
      assert.equal(notifGet.status, 200);
      const notifJson = await notifGet.json();
      assert.ok(notifJson.pagination);
      pass('5. Moderator RBAC (403/200) and paginated notifications verified');
    } catch (e) {
      fail('5. Moderator RBAC & notifications', e);
    }
  } finally {
    if (privateComm) await prisma.community.delete({ where: { id: privateComm.id } }).catch(() => {});
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    if (userC) await prisma.user.delete({ where: { id: userC.id } }).catch(() => {});
    if (modUser) await prisma.user.delete({ where: { id: modUser.id } }).catch(() => {});
    await prisma.$disconnect();
  }

  console.log('================================================================');
  console.log(`Phase 12 Community QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
