import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { waterIntakeSchema, waterQuerySchema, hydrationGoalSchema } from '@/lib/validations';
import { getHydrationData } from '@/lib/services/hydration';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`water:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const parsedQuery = waterQuerySchema.safeParse({
      date: searchParams.get('date') || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      beverageType: searchParams.get('beverageType') || undefined,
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

    const data = await getHydrationData(user.id, parsedQuery.data);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch water error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve hydration records' },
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

    const rl = checkRateLimit(`water:post:${user.id}`, 60, 60 * 1000);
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

    // Support legacy action=SET_GOAL from older callers
    if (body?.action === 'SET_GOAL') {
      const parsed = hydrationGoalSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.errors[0]?.message || 'Invalid goal data' },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }
      const { dailyTargetMl, isDisabled, effectiveFrom, notes } = parsed.data;
      const effDate = effectiveFrom ? new Date(effectiveFrom) : new Date();
      const goal = await prisma.hydrationGoal.upsert({
        where: { userId: user.id },
        update: {
          dailyTargetMl: Number(dailyTargetMl),
          isDisabled: Boolean(isDisabled),
          effectiveFrom: effDate,
          notes: notes || null,
        },
        create: {
          userId: user.id,
          dailyTargetMl: Number(dailyTargetMl) || 2000,
          isDisabled: Boolean(isDisabled),
          effectiveFrom: effDate,
          notes: notes || null,
        },
      });
      return NextResponse.json({ goal }, { headers: NO_STORE_HEADERS });
    }

    const parsed = waterIntakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid water intake data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { amountMl, beverageType, date, consumedAt, notes } = parsed.data;
    const timestamp = new Date(consumedAt || date);

    const entry = await prisma.waterIntake.create({
      data: {
        userId: user.id,
        amountMl: Number(amountMl),
        beverageType: beverageType || 'WATER',
        date: timestamp,
        notes: notes || null,
      },
    });

    return NextResponse.json({ entry }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Log water error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to log water intake' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'hydration', route: '/api/journey/water' });
export const POST = withMonitoring(handlePOST, { module: 'hydration', route: '/api/journey/water' });
