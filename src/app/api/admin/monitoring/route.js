import { NextResponse } from 'next/server';
import { getSessionUser, hasRole } from '@/lib/auth';
import prisma from '@/lib/db';
import { getMonitoringSnapshot } from '@/lib/monitoring/metrics';
import { acknowledgeAlert } from '@/lib/monitoring/tracker';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function getHandler() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (!hasRole(user.role, ['ADMIN'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  let dbConnected = false;
  let dbPingMs = null;
  let activeConnections = null;

  const pingStart = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
    dbPingMs = Date.now() - pingStart;
    const poolRows = await prisma.$queryRaw`
      SELECT COUNT(*)::int AS active
      FROM pg_stat_activity
      WHERE datname = current_database()
    `;
    activeConnections = poolRows?.[0]?.active ?? null;
  } catch {
    dbConnected = false;
  }

  const snapshot = getMonitoringSnapshot();

  return NextResponse.json(
    {
      monitoring: {
        status: dbConnected ? 'healthy' : 'degraded',
        environment: process.env.NODE_ENV || 'development',
        ...snapshot,
        database: {
          ...snapshot.database,
          connected: dbConnected,
          pingMs: dbPingMs,
          activeConnections,
        },
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

async function postHandler(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (!hasRole(user.role, ['ADMIN'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const body = await request.json();
  if (body?.action === 'acknowledge' && body?.alertId) {
    const updated = acknowledgeAlert(String(body.alertId), user.id);
    if (!updated) {
      return NextResponse.json({ error: 'Alert not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }
    return NextResponse.json({ alert: updated }, { status: 200, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400, headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(getHandler, { module: 'admin', route: '/api/admin/monitoring' });
export const POST = withMonitoring(postHandler, { module: 'admin', route: '/api/admin/monitoring' });
