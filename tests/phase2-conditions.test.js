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
  const password = 'Phase2User!23';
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
    name,
    cookie: extractCookie(loginRes),
  };
}

async function main() {
  console.log('================================================================');
  console.log('HealthHub Phase 2: Condition Discovery & Privacy Verification');
  console.log('================================================================');

  try {
    // 1. Unauthenticated access to /api/journey/conditions blocked (401)
    const unauthGet = await fetch(`${BASE_URL}/api/journey/conditions`);
    assert.equal(unauthGet.status, 401);
    const unauthPost = await fetch(`${BASE_URL}/api/journey/conditions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conditionId: '00000000-0000-0000-0000-000000000000' }),
    });
    assert.equal(unauthPost.status, 401);
    pass('10. Unauthenticated requests cannot read or modify personal condition records (401)');

    // Fetch condition catalog
    const catRes = await fetch(`${BASE_URL}/api/conditions?limit=5`);
    assert.equal(catRes.status, 200);
    const catJson = await catRes.json();
    assert.ok(catJson.conditions.length > 0, 'Seeded conditions must exist');
    const cond = catJson.conditions[0];

    const userA = await registerAndLogin('p2_userA');
    const userB = await registerAndLogin('p2_userB');

    // 2. Add condition -> defaults to private (isPublicOnProfile: false)
    const addRes = await fetch(`${BASE_URL}/api/journey/conditions`, {
      method: 'POST',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conditionId: cond.id,
        diagnosedYear: 2021,
        status: 'Managing',
      }),
    });
    assert.equal(addRes.status, 201);
    const addJson = await addRes.json();
    assert.equal(addJson.condition.isPublicOnProfile, false);
    const ucId = addJson.condition.id;
    pass('1. Newly added condition is private by default (isPublicOnProfile=false)');

    // 3. Duplicate condition prevented (409)
    const dupRes = await fetch(`${BASE_URL}/api/journey/conditions`, {
      method: 'POST',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ conditionId: cond.id }),
    });
    assert.equal(dupRes.status, 409);
    pass('9. Duplicate condition assignment prevented (409)');

    // 4. Cross-user modification blocked (403)
    const bPatch = await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'PATCH',
      headers: { Cookie: userB.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicOnProfile: true }),
    });
    assert.equal(bPatch.status, 403);
    const bDel = await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'DELETE',
      headers: { Cookie: userB.cookie },
    });
    assert.equal(bDel.status, 403);
    pass('2. Cross-user condition update/delete blocked (403)');

    // 5. Make User A profile PUBLIC, keep condition private -> condition NOT visible on profile or condition members
    await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileVisibility: 'PUBLIC' }),
    });

    const profBeforeShare = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`);
    assert.equal(profBeforeShare.status, 200);
    const profBeforeJson = await profBeforeShare.json();
    assert.equal(profBeforeJson.profile.sharedConditions.length, 0);

    const detailBeforeShare = await fetch(`${BASE_URL}/api/conditions/${cond.slug}`);
    const detailBeforeJson = await detailBeforeShare.json();
    assert.ok(!detailBeforeJson.members.some((m) => m.id === userA.id));
    pass('3a. Private condition does NOT appear on PUBLIC profile or condition discovery');

    // 6. Explicitly share condition, but set profile to PRIVATE -> still hidden from others
    await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'PATCH',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicOnProfile: true }),
    });
    await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileVisibility: 'PRIVATE' }),
    });
    const detailPrivProf = await fetch(`${BASE_URL}/api/conditions/${cond.slug}`, {
      headers: { Cookie: userB.cookie },
    });
    const detailPrivProfJson = await detailPrivProf.json();
    assert.ok(!detailPrivProfJson.members.some((m) => m.id === userA.id));
    pass('4. PRIVATE profile cannot be discovered in condition members even if condition is shared');

    // 7. Set profile to MEMBERS_ONLY -> hidden from guests, visible to signed-in User B without private fields
    await fetch(`${BASE_URL}/api/profile`, {
      method: 'PUT',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ profileVisibility: 'MEMBERS_ONLY' }),
    });
    const detailGuest = await fetch(`${BASE_URL}/api/conditions/${cond.slug}`);
    const detailGuestJson = await detailGuest.json();
    assert.ok(!detailGuestJson.members.some((m) => m.id === userA.id));

    const detailMember = await fetch(`${BASE_URL}/api/conditions/${cond.slug}`, {
      headers: { Cookie: userB.cookie },
    });
    const detailMemberJson = await detailMember.json();
    const matched = detailMemberJson.members.find((m) => m.id === userA.id);
    assert.ok(matched, 'MEMBERS_ONLY profile should be visible to signed-in User B');
    assert.equal(matched.diagnosedYear, undefined);
    assert.equal(matched.status, undefined);
    pass('5 & 8. MEMBERS_ONLY requires auth and never exposes diagnosedYear/status');

    // 8. Revoking sharing immediately removes profile & condition discovery visibility
    await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'PATCH',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicOnProfile: false }),
    });
    const profAfterRevoke = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userB.cookie },
    });
    const profAfterRevokeJson = await profAfterRevoke.json();
    assert.equal(profAfterRevokeJson.profile.sharedConditions.length, 0);
    pass('7. Revoking sharing immediately removes profile visibility');

    // 9. Re-share then delete -> removes profile visibility
    await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'PATCH',
      headers: { Cookie: userA.cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublicOnProfile: true }),
    });
    const delRes = await fetch(`${BASE_URL}/api/journey/conditions/${ucId}`, {
      method: 'DELETE',
      headers: { Cookie: userA.cookie },
    });
    assert.equal(delRes.status, 200);
    const profAfterDelete = await fetch(`${BASE_URL}/api/users/${userA.id}/profile`, {
      headers: { Cookie: userB.cookie },
    });
    const profAfterDeleteJson = await profAfterDelete.json();
    assert.equal(profAfterDeleteJson.profile.sharedConditions.length, 0);
    pass('6. Deleting a condition removes its profile visibility');
  } catch (err) {
    fail('Phase 2 Condition Privacy QA', err);
  }

  console.log('================================================================');
  console.log(`Phase 2 Condition QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');
  if (failed > 0) process.exit(1);
}

main();
