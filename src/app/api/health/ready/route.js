import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { triggerAlert, resolveAlert } from '@/lib/monitoring/tracker';
import { logger } from '@/lib/monitoring/logger';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

/**
 * Readiness probe: verifies required dependencies (PostgreSQL & Private Vault)
 * without exposing connection strings, error stack traces, or host details.
 */
export async function GET() {
  let dbReady = false;
  let storageReady = false;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbReady = true;
    resolveAlert('db:connectivity');
  } catch (err) {
    logger.error('health.readiness_db_failed', {
      module: 'health',
      error: err,
    });
    triggerAlert({
      key: 'db:connectivity',
      severity: 'CRITICAL',
      title: 'Database readiness check failed',
      trigger: 'PostgreSQL did not respond to SELECT 1',
      escalation: 'Verify PostgreSQL service and DATABASE_URL immediately.',
    });
  }

  try {
    const vaultDir = path.resolve(process.cwd(), 'storage', 'private_vault');
    await fs.mkdir(vaultDir, { recursive: true });
    await fs.access(vaultDir);
    storageReady = true;
    resolveAlert('storage:failure');
  } catch (err) {
    logger.error('health.readiness_storage_failed', {
      module: 'storage',
      error: err,
    });
    triggerAlert({
      key: 'storage:failure',
      severity: 'HIGH',
      title: 'Private Document Vault readiness check failed',
      trigger: 'Vault directory is inaccessible',
      escalation: 'Check filesystem permissions on storage/private_vault.',
    });
  }

  const allReady = dbReady && storageReady;

  return NextResponse.json(
    {
      status: allReady ? 'ready' : 'not_ready',
      checks: {
        database: dbReady ? 'ok' : 'unavailable',
        storage: storageReady ? 'ok' : 'unavailable',
      },
      timestamp: new Date().toISOString(),
    },
    { status: allReady ? 200 : 503, headers: NO_STORE_HEADERS }
  );
}
