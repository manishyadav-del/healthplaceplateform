import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { hydrationGoalSchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const goal = await prisma.hydrationGoal.findUnique({
      where: { userId: user.id },
    });

    return NextResponse.json(
      {
        goal: goal || {
          dailyTargetMl: 2000,
          isDisabled: false,
          effectiveFrom: null,
          notes: null,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Get hydration goal error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve hydration goal' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`water-goals:post:${user.id}`, 30, 60 * 1000);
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

    const parsed = hydrationGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid hydration goal data' },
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
  } catch (error) {
    console.error('Save hydration goal error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to save hydration goal' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
