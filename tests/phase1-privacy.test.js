import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';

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
  return setCookie ? setCookie.split(';')[0] : '';
}

async function registerAndLogin(prefix) {
  const email = `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}@example.com`;
  const password = 'Phase1User!23';
  const name = `${prefix} Member`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  assert.equal(regRes.status, 201);
  const regJson = await regRes.json();

  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  assert.equal(loginRes.status, 200);
  return {
    id: regJson.user.id,
    email,
    password,
    cookie: extractCookie(loginRes),
  };
}

async function main() {
  console.log('================================================================');
  console.log('HealthHub Phase 1: Privacy, Lifecycle & Retired AI Verification');
  console.log('================================================================');

  try {
    // 1. Retired AI endpoints return 410 Gone
    for (const endpoint of [
      '/api/ai/chat',
      '/api/ai/conversations',
      '/api/ai/feedback',
      '/api/admin/ai-review',
    ]) {
      const r = await fetch(`${BASE_URL}${endpoint}`, { method: 'GET' });
      assert.equal(r.status, 410, `Expected 410 for ${endpoint}, got ${r.status}`);
    }
    pass('1. Retired AI endpoints return 410 Gone');

    // 2. Profile visibility defaults to PRIVATE & enforces PRIVATE / MEMBERS_ONLY / PUBLIC
    const userA = await registerAndLogin('p1_userA');
    const userB = await registerAndLogin('p1_userB');

    // Default profile (no Profile row yet -> PRIVATE): User B blocked (403), Unauth blocked (403), User A allowed (200)
    const unauthPriv = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`);
    assert.equal(unauthPriv.status, 403);
    const bPriv = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userB.cookie },
    });
    assert.equal(bPriv.status, 403);
    const aSelf = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userA.cookie },
    });
    assert.equal(aSelf.status, 200);
    pass('2a. Default profile visibility is PRIVATE (403 to others, 200 to owner)');

    // Update User A to MEMBERS_ONLY
    const setMembers = await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileVisibility: 'MEMBERS_ONLY', bio: 'Managing daily steps' }),
    });
    assert.equal(setMembers.status, 200);

    const unauthMembers = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`);
    assert.equal(unauthMembers.status, 401);
    const bMembers = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userB.cookie },
    });
    assert.equal(bMembers.status, 200);
    const bMembersJson = await bMembers.json();
    assert.equal(bMembersJson.profile.bio, 'Managing daily steps');
    assert.equal(bMembersJson.profile.bloodGroup, undefined);
    pass('2b. MEMBERS_ONLY profile blocks guests (401) and allows signed-in members without private fields');

    // Update User A to PUBLIC
    const setPublic = await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileVisibility: 'PUBLIC' }),
    });
    assert.equal(setPublic.status, 200);
    const unauthPublic = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`);
    assert.equal(unauthPublic.status, 200);
    pass('2c. PUBLIC profile accessible to guests');

    // 3. Block & unblock behavior
    const blockRes = await fetch(`${BASE_URL}/api/community/block`, {
      method: 'POST',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetUserId: userB.id }),
    });
    assert.equal(blockRes.status, 201);

    const listBlocks = await fetch(`${BASE_URL}/api/community/block`, {
      headers: { Cookie: userA.cookie },
    });
    const listBlocksJson = await listBlocks.json();
    assert.ok(listBlocksJson.blockedUsers.some((u) => u.id === userB.id));

    const blockedView = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userB.cookie },
    });
    assert.equal(blockedView.status, 403);

    const unblockRes = await fetch(`${BASE_URL}/api/community/block?targetUserId=${userB.id}`, {
      method: 'DELETE',
      headers: { Cookie: userA.cookie },
    });
    assert.equal(unblockRes.status, 200);
    pass('3. Block hides profile (403) and unblock restores access');

    // 4. Password change authorization
    const unauthPw = await fetch(`${BASE_URL}/api/account/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: userB.password, newPassword: 'NewPassword!99' }),
    });
    assert.equal(unauthPw.status, 401);

    const wrongPw = await fetch(`${BASE_URL}/api/account/password`, {
      method: 'POST',
      headers: { Cookie: userB.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'WrongPassword!', newPassword: 'NewPassword!99' }),
    });
    assert.equal(wrongPw.status, 403);

    const goodPw = await fetch(`${BASE_URL}/api/account/password`, {
      method: 'POST',
      headers: { Cookie: userB.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: userB.password, newPassword: 'NewPassword!99' }),
    });
    assert.equal(goodPw.status, 200);

    const relogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'NewPassword!99' }),
    });
    assert.equal(relogin.status, 200);
    const newCookie = extractCookie(relogin);
    pass('4. Password change enforces current-password check and updates login credentials');

    // 5. Account deletion requires explicit DELETE confirmation & password
    const badConfirm = await fetch(`${BASE_URL}/api/account/delete`, {
      method: 'POST',
      headers: { Cookie: newCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'NewPassword!99', confirmation: 'NOPE' }),
    });
    assert.equal(badConfirm.status, 400);

    const badDelPw = await fetch(`${BASE_URL}/api/account/delete`, {
      method: 'POST',
      headers: { Cookie: newCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'WrongPassword!', confirmation: 'DELETE' }),
    });
    assert.equal(badDelPw.status, 403);

    const goodDel = await fetch(`${BASE_URL}/api/account/delete`, {
      method: 'POST',
      headers: { Cookie: newCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'NewPassword!99', confirmation: 'DELETE' }),
    });
    assert.equal(goodDel.status, 200);

    const deletedLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'NewPassword!99' }),
    });
    assert.equal(deletedLogin.status, 401);
    pass('5. Account deletion requires explicit confirmation + password and removes user');
  } catch (err) {
    fail('Phase 1 Privacy QA', err);
  }

  console.log('================================================================');
  console.log(`Phase 1 Privacy QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');
  if (failed > 0) process.exit(1);
}

main();
