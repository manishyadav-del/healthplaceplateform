/**
 * Phase 8 Automated Security & Production Readiness Verification Suite
 * Tests auth hardening, token non-disclosure, RBAC, anonymous post privacy,
 * document magic-byte & path traversal protection, and HTTP security headers.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { storage } from '../src/lib/storage.js';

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

async function runSecurityTests() {
  console.log('================================================================');
  console.log('Phase 8 QA: Platform Security, Privacy & Production Readiness');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    // -------------------------------------------------------------
    // 1. Storage Path Traversal & Magic-Byte Signature Tests
    // -------------------------------------------------------------
    let traversalBlocked = false;
    try {
      await storage.getFileBuffer('../../.env');
    } catch {
      traversalBlocked = true;
    }
    assert(traversalBlocked, '1. Storage getFileBuffer prevents path traversal to ../../.env');

    let spoofedMimeRejected = false;
    try {
      await storage.saveFile(Buffer.from('MZ_FAKE_EXE_BYTES'), 'evil.pdf', 'application/pdf');
    } catch {
      spoofedMimeRejected = true;
    }
    assert(spoofedMimeRejected, '1. Storage saveFile rejects spoofed PDF MIME with non-PDF bytes');

    let oversizedRejected = false;
    try {
      const bigBuf = Buffer.alloc(10 * 1024 * 1024 + 10, 0x41);
      await storage.saveFile(bigBuf, 'huge.txt', 'text/plain');
    } catch {
      oversizedRejected = true;
    }
    assert(oversizedRejected, '1. Storage saveFile rejects files exceeding 10MB');

    // -------------------------------------------------------------
    // 2. Setup Two Users & Seeded Community Check
    // -------------------------------------------------------------
    const passwordHash = await bcrypt.hash('SecurityTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `sec_a_${ts}@healthplatform.org`, passwordHash, name: 'Security User A' },
    });
    userB = await prisma.user.create({
      data: { email: `sec_b_${ts}@healthplatform.org`, passwordHash, name: 'Security User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP Security Tests against ${baseUrl} ---`);

    // 2a. Security Headers Check
    const homeRes = await fetch(`${baseUrl}/login`);
    assert(
      homeRes.headers.get('x-content-type-options') === 'nosniff' &&
        homeRes.headers.get('x-frame-options') === 'DENY' &&
        homeRes.headers.get('referrer-policy') === 'strict-origin-when-cross-origin',
      '2. HTTP security headers (nosniff, DENY, Referrer-Policy) present on responses'
    );

    // 2b. Invalid / Tampered JWT cookie rejected
    const badJwtRes = await fetch(`${baseUrl}/api/dashboard/overview`, {
      headers: { Cookie: 'health_session_token=invalid.jwt.token' },
    });
    assert(badJwtRes.status === 401, '2. Tampered JWT session cookie rejected with 401');

    // 2c. Forgot password MUST NOT disclose resetToken or resetLink
    const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email }),
    });
    const forgotJson = await forgotRes.json();
    assert(
      forgotRes.status === 200 &&
        forgotJson.resetToken === undefined &&
        forgotJson.resetLink === undefined,
      '2. Security: Forgot-password response does NOT leak resetToken or resetLink'
    );

    // Authenticate User A & User B
    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'SecurityTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '2. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'SecurityTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '2. User B authenticated');

    // 2d. RBAC: Regular user blocked from Admin API
    const adminRes = await fetch(`${baseUrl}/api/admin/users`, { headers: { Cookie: cookieA } });
    assert(adminRes.status === 403, '3. RBAC: Regular USER blocked from /api/admin/users (403)');

    // 2e. Logout clears session cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    const logoutCookie = logoutRes.headers.get('set-cookie') || '';
    assert(
      logoutRes.status === 200 && logoutCookie.includes('Max-Age=0'),
      '3. Logout invalidates session cookie with Max-Age=0'
    );

    // 2f. Anonymous Community Post Privacy & Unauthorized Edit Protection
    const community = await prisma.community.findFirst();
    if (community) {
      const postRes = await fetch(`${baseUrl}/api/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookieA },
        body: JSON.stringify({
          communityId: community.id,
          title: 'Anonymous Symptom Question',
          content: 'Asking anonymously about mild fatigue.',
          isAnonymous: true,
        }),
      });
      const postJson = await postRes.json();
      const postId = postJson.post?.id;
      assert(postRes.status === 201 && postId, '4. Anonymous community post created');

      const bReadPost = await fetch(`${baseUrl}/api/posts/${postId}`, { headers: { Cookie: cookieB } });
      const bReadJson = await bReadPost.json();
      assert(
        bReadPost.status === 200 &&
          bReadJson.post?.authorId === null &&
          bReadJson.post?.author?.id === 'anonymous',
        '4. Security: Anonymous post masks BOTH author and authorId from other users'
      );

      const bEditPost = await fetch(`${baseUrl}/api/posts/${postId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookieB },
        body: JSON.stringify({ title: 'Tampered', content: 'Tampered content body' }),
      });
      assert(bEditPost.status === 403, '4. Security: User B cannot edit User A post (403)');

      await prisma.post.delete({ where: { id: postId } }).catch(() => {});
    }

    // 5. Private community isolation & profile no-store
    const privComm = await prisma.community.create({
      data: {
        name: `Sec Priv Comm ${ts}`,
        slug: `sec-priv-comm-${ts}`,
        description: 'Private test circle',
        category: 'General Health',
        isPrivate: true,
      },
    });
    try {
      await prisma.communityMember.create({
        data: { communityId: privComm.id, userId: userA.id, role: 'MEMBER' },
      });

      const privSlugRes = await fetch(`${baseUrl}/api/communities/${privComm.slug}`, {
        headers: { Cookie: cookieB },
      });
      const privSlugJson = await privSlugRes.json();
      assert(
        privSlugRes.status === 200 && Array.isArray(privSlugJson.community?.members) && privSlugJson.community.members.length === 0,
        '5. Security: Private community omits member list from non-members'
      );

      const privPostsRes = await fetch(`${baseUrl}/api/posts?community=${privComm.slug}`, {
        headers: { Cookie: cookieB },
      });
      assert(privPostsRes.status === 403, '5. Security: Non-member blocked from reading private community posts (403)');

      const profUnauth = await fetch(`${baseUrl}/api/profile`);
      assert(profUnauth.status === 401, '5. Security: Unauthenticated /api/profile returns 401');

      const profAuth = await fetch(`${baseUrl}/api/profile`, { headers: { Cookie: cookieA } });
      assert(
        profAuth.status === 200 && profAuth.headers.get('cache-control') === 'no-store',
        '5. Security: Authenticated /api/profile returns Cache-Control: no-store'
      );
    } finally {
      await prisma.community.delete({ where: { id: privComm.id } }).catch(() => {});
    }

    console.log('================================================================');
    console.log(`Phase 8 Security QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Security test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runSecurityTests();
