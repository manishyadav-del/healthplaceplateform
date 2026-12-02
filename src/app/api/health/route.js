import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET() {
  const startTime = Date.now();
  let dbStatus = 'disconnected';
  let dbError = null;

  try {
    // Perform quick query to verify PostgreSQL connection
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (err) {
    dbError = err.message;
  }

  const responseTimeMs = Date.now() - startTime;
  const isHealthy = dbStatus === 'connected';

  return NextResponse.json(
    {
      status: isHealthy ? 'healthy' : 'degraded',
      service: 'personal-health-journey-platform',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        error: dbError,
        responseTimeMs,
      },
      environment: process.env.NODE_ENV || 'development',
    },
    { status: isHealthy ? 200 : 503 }
  );
}
