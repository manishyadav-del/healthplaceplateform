import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { redactData, redactString } from '../src/lib/monitoring/redact.js';
import { formatStructuredLog } from '../src/lib/monitoring/logger.js';
import { runWithCorrelation } from '../src/lib/monitoring/context.js';
import { captureException, triggerAlert, resolveAlert } from '../src/lib/monitoring/tracker.js';
import { getMonitoringSnapshot, recordDbQuery } from '../src/lib/monitoring/metrics.js';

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

async function runUnitTests() {
  // 1. Sensitive-data redaction
  try {
    const raw = {
      password: 'MySecretPassword123!',
      token: 'tok_abc123',
      notes: 'Patient reported chest pain',
      diagnosis: 'Hypertension',
      dosage: '10mg daily',
      email: 'patient@example.com',
      nested: {
        cookie: 'health_session_token=eyJhbGciOiJIUzI1NiJ9.payload.sig',
        safeField: 'ok',
      },
    };
    const redacted = redactData(raw);
    assert.equal(redacted.password, '[REDACTED]');
    assert.equal(redacted.token, '[REDACTED]');
    assert.equal(redacted.notes, '[REDACTED]');
    assert.equal(redacted.diagnosis, '[REDACTED]');
    assert.equal(redacted.dosage, '[REDACTED]');
    assert.equal(redacted.email, 'p***@example.com');
    assert.equal(redacted.nested.cookie, '[REDACTED]');
    assert.equal(redacted.nested.safeField, 'ok');

    const scrubbedStr = redactString(
      'Failed connect postgresql://postgres:secretpass@127.0.0.1:5433/db with Bearer abcdef123456 and eyJhbGciOiJIUzI1NiJ9.aaa.bbb'
    );
    assert.ok(!scrubbedStr.includes('secretpass'));
    assert.ok(!scrubbedStr.includes('abcdef123456'));
    assert.ok(!scrubbedStr.includes('eyJhbGciOiJIUzI1NiJ9'));
    pass('1. Sensitive-data & PHI redaction scrubs secrets, tokens, DB URLs, and medical fields');
  } catch (e) {
    fail('1. Sensitive-data & PHI redaction', e);
  }

  // 2. Structured logging & correlation context
  try {
    const entry = runWithCorrelation({ correlationId: 'corr-test-123', module: 'test-mod' }, () =>
      formatStructuredLog('WARN', 'test.event', {
        durationMs: 42,
        error: new Error('Test error with Bearer secret_xyz'),
        context: { password: 'hidden', count: 3 },
      })
    );
    assert.ok(entry.timestamp);
    assert.equal(entry.level, 'WARN');
    assert.equal(entry.service, 'personal-health-platform');
    assert.equal(entry.module, 'test-mod');
    assert.equal(entry.event, 'test.event');
    assert.equal(entry.correlationId, 'corr-test-123');
    assert.equal(entry.durationMs, 42);
    assert.ok(!entry.error.message.includes('secret_xyz'));
    assert.equal(entry.context.password, '[REDACTED]');
    assert.equal(entry.context.count, 3);
    pass('2. Structured logger includes correlationId, metadata, and redacted error/context');
  } catch (e) {
    fail('2. Structured logger', e);
  }

  // 3. Error grouping & alert deduplication
  try {
    const fp1 = captureException(new Error('Disk quota warning'), {
      module: 'storage',
      route: '/api/journey/documents',
    });
    const fp2 = captureException(new Error('Disk quota warning'), {
      module: 'storage',
      route: '/api/journey/documents',
    });
    assert.equal(fp1, fp2);

    const a1 = triggerAlert({
      key: 'test:dedup',
      severity: 'HIGH',
      title: 'Test alert',
      trigger: 'Unit test',
    });
    const a2 = triggerAlert({
      key: 'test:dedup',
      severity: 'HIGH',
      title: 'Test alert',
      trigger: 'Unit test',
    });
    assert.equal(a1.deduplicated, false);
    assert.equal(a2.deduplicated, true);
    assert.equal(a2.alert.count, 2);
    resolveAlert('test:dedup');
    pass('3. Error grouping by fingerprint and alert deduplication prevent alert storms');
  } catch (e) {
    fail('3. Error grouping & alert deduplication', e);
  }

  // 4. Database failure handling & metric tracking
  try {
    const before = getMonitoringSnapshot().database.queryErrors;
    recordDbQuery({ operation: 'SELECT User', durationMs: 250, error: true });
    captureException(Object.assign(new Error('Connection refused'), { code: 'P1001' }), {
      module: 'database',
    });
    const snap = getMonitoringSnapshot();
    assert.equal(snap.database.queryErrors, before + 1);
    assert.ok(snap.alerts.some((a) => a.key === 'db:connectivity' && a.status === 'ACTIVE'));
    resolveAlert('db:connectivity');
    pass('4. Database failure tracking records queryErrors and triggers db:connectivity alert');
  } catch (e) {
    fail('4. Database failure handling', e);
  }
}

async function runHttpTests() {
  console.log(`\n--- Running HTTP Monitoring & Observability Tests against ${BASE_URL} ---`);

  // 5. Liveness & Readiness endpoints
  try {
    const liveRes = await fetch(`${BASE_URL}/api/health`);
    assert.equal(liveRes.status, 200);
    const liveJson = await liveRes.json();
    assert.equal(liveJson.status, 'ok');
    assert.equal(liveJson.database, undefined);

    const readyRes = await fetch(`${BASE_URL}/api/health/ready`);
    assert.equal(readyRes.status, 200);
    const readyJson = await readyRes.json();
    assert.equal(readyJson.status, 'ready');
    assert.equal(readyJson.checks.database, 'ok');
    assert.equal(readyJson.checks.storage, 'ok');
    assert.equal(readyJson.database?.error, undefined);
    pass('5. /api/health (liveness) and /api/health/ready (readiness) return safe status');
  } catch (e) {
    fail('5. Health & Readiness endpoints', e);
  }

  // 6. Correlation ID propagation
  try {
    const customId = 'req-corr-test-999';
    const res = await fetch(`${BASE_URL}/api/communities`, {
      headers: { 'x-correlation-id': customId },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-correlation-id'), customId);
    pass('6. API instrumentation propagates X-Correlation-ID header');
  } catch (e) {
    fail('6. Correlation ID propagation', e);
  }

  // 7. Client error ingestion & redaction
  try {
    const res = await fetch(`${BASE_URL}/api/monitoring/client-error`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'TypeError',
        message: 'Cannot read property of undefined for user@test.com',
        route: '/dashboard',
      }),
    });
    assert.equal(res.status, 202);
    pass('7. Client error endpoint records sanitized runtime errors (202)');
  } catch (e) {
    fail('7. Client error ingestion', e);
  }

  // 8. Admin monitoring authorization & live data
  const ts = Date.now();
  let testUser = null;
  let testAdmin = null;
  try {
    const passwordHash = await bcrypt.hash('MonitorTest123!', 10);
    testUser = await prisma.user.create({
      data: { email: `mon_user_${ts}@healthplatform.org`, passwordHash, name: 'Mon User', role: 'USER' },
    });
    testAdmin = await prisma.user.create({
      data: { email: `mon_admin_${ts}@healthplatform.org`, passwordHash, name: 'Mon Admin', role: 'ADMIN' },
    });

    // Unauthenticated -> 401
    const unauthRes = await fetch(`${BASE_URL}/api/admin/monitoring`);
    assert.equal(unauthRes.status, 401);

    // Regular user -> 403
    const userLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email, password: 'MonitorTest123!' }),
    });
    assert.equal(userLogin.status, 200);
    const userCookie = extractCookie(userLogin);
    const userMonRes = await fetch(`${BASE_URL}/api/admin/monitoring`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(userMonRes.status, 403);

    // Admin user -> 200
    const adminLogin = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testAdmin.email, password: 'MonitorTest123!' }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);
    const adminMonRes = await fetch(`${BASE_URL}/api/admin/monitoring`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminMonRes.status, 200);
    assert.equal(adminMonRes.headers.get('cache-control'), 'no-store');
    const monJson = await adminMonRes.json();
    assert.ok(monJson.monitoring);
    assert.equal(monJson.monitoring.database.connected, true);
    assert.ok(monJson.monitoring.requests.total >= 1);
    pass('8. Admin monitoring endpoint enforces 401/403 RBAC and returns real telemetry');
  } catch (e) {
    fail('8. Admin monitoring authorization & telemetry', e);
  } finally {
    if (testUser) await prisma.user.delete({ where: { id: testUser.id } }).catch(() => {});
    if (testAdmin) await prisma.user.delete({ where: { id: testAdmin.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

async function main() {
  console.log('================================================================');
  console.log('Phase 10 QA: Monitoring, Observability & Privacy');
  console.log('================================================================');
  await runUnitTests();
  await runHttpTests();
  console.log('================================================================');
  console.log(`Phase 10 Monitoring QA Results: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
