import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { sleepGoalSchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const goal = await prisma.sleepGoal.findUnique({
      where: { userId: user.id },
    });

    return NextResponse.json(
      {
        goal: goal || {
          targetMinutes: 480,
          effectiveFrom: null,
          notes: null,
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Get sleep goal error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve sleep goal' },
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

    const rl = checkRateLimit(`sleep-goals:post:${user.id}`, 30, 60 * 1000);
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

    const parsed = sleepGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid sleep goal data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { targetMinutes, effectiveFrom, notes } = parsed.data;
    const effDate = effectiveFrom ? new Date(effectiveFrom) : new Date();

    const goal = await prisma.sleepGoal.upsert({
      where: { userId: user.id },
      update: {
        targetMinutes: Number(targetMinutes),
        effectiveFrom: effDate,
        notes: notes || null,
      },
      create: {
        userId: user.id,
        targetMinutes: Number(targetMinutes) || 480,
        effectiveFrom: effDate,
        notes: notes || null,
      },
    });

    return NextResponse.json({ goal }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Save sleep goal error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to save sleep goal' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
