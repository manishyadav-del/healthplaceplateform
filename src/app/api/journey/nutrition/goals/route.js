import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { nutritionGoalSchema } from '@/lib/validations';
import { formatGoalResponse } from '@/lib/services/nutrition';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const goal = await prisma.nutritionGoal.findUnique({
      where: { userId: user.id },
    });

    return NextResponse.json({ goal: formatGoalResponse(goal) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch nutrition goals error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve nutrition goals' },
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

    const rl = checkRateLimit(`nutrition-goals:post:${user.id}`, 30, 60 * 1000);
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

    const parsed = nutritionGoalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid nutrition goal' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const d = parsed.data;
    const calorieTarget = d.calorieTarget ?? d.dailyCalories;
    const proteinTarget = d.proteinTarget ?? d.dailyProtein;
    const carbTarget = d.carbTarget ?? d.dailyCarbohydrates;
    const fatTarget = d.fatTarget ?? d.dailyFats;
    const fiberTarget = d.fiberTarget ?? d.dailyFibre;
    const effectiveFrom = d.effectiveFrom ? new Date(d.effectiveFrom) : new Date();

    const goal = await prisma.nutritionGoal.upsert({
      where: { userId: user.id },
      update: {
        ...(calorieTarget !== undefined ? { calorieTarget: calorieTarget !== null ? Number(calorieTarget) : null } : {}),
        ...(proteinTarget !== undefined ? { proteinTarget: proteinTarget !== null ? Number(proteinTarget) : null } : {}),
        ...(carbTarget !== undefined ? { carbTarget: carbTarget !== null ? Number(carbTarget) : null } : {}),
        ...(fatTarget !== undefined ? { fatTarget: fatTarget !== null ? Number(fatTarget) : null } : {}),
        ...(fiberTarget !== undefined ? { fiberTarget: fiberTarget !== null ? Number(fiberTarget) : null } : {}),
        effectiveFrom,
        notes: d.notes !== undefined ? d.notes || null : undefined,
      },
      create: {
        userId: user.id,
        calorieTarget: calorieTarget !== undefined && calorieTarget !== null ? Number(calorieTarget) : 2000,
        proteinTarget: proteinTarget !== undefined && proteinTarget !== null ? Number(proteinTarget) : 60,
        carbTarget: carbTarget !== undefined && carbTarget !== null ? Number(carbTarget) : 250,
        fatTarget: fatTarget !== undefined && fatTarget !== null ? Number(fatTarget) : 60,
        fiberTarget: fiberTarget !== undefined && fiberTarget !== null ? Number(fiberTarget) : 30,
        effectiveFrom,
        notes: d.notes || null,
      },
    });

    return NextResponse.json({ goal: formatGoalResponse(goal) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Save nutrition goals error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to save nutrition goals' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
