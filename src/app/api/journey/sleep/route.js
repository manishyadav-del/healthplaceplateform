import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { sleepRecordSchema, sleepQuerySchema } from '@/lib/validations';
import {
  normalizeSleepPayload,
  checkSleepOverlap,
  formatSleepRecord,
  getSleepData,
} from '@/lib/services/sleep';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`sleep:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const parsedQuery = sleepQuerySchema.safeParse({
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      recordType: searchParams.get('recordType') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
      range: searchParams.get('range') || undefined,
      timezone: searchParams.get('timezone') || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: parsedQuery.error.errors[0]?.message || 'Invalid query parameters' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const data = await getSleepData(user.id, parsedQuery.data);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch sleep error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve sleep records' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`sleep:post:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
    }

    const parsed = sleepRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid sleep data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    let normalized;
    try {
      normalized = normalizeSleepPayload(parsed.data);
    } catch (calcErr) {
      return NextResponse.json({ error: calcErr.message }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const overlap = await checkSleepOverlap(user.id, normalized.bedtime, normalized.wakeTime);
    if (overlap) {
      return NextResponse.json(
        { error: 'A sleep record already exists that overlaps with this time period' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const record = await prisma.sleepRecord.create({
      data: {
        userId: user.id,
        ...normalized,
      },
    });

    return NextResponse.json({ record: formatSleepRecord(record) }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Create sleep record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to record sleep session' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'sleep', route: '/api/journey/sleep' });
export const POST = withMonitoring(handlePOST, { module: 'sleep', route: '/api/journey/sleep' });
