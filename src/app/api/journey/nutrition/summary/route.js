import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { nutritionGoalSchema } from '@/lib/validations';
import { getNutritionAnalytics, formatGoalResponse } from '@/lib/services/nutrition';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    const timeZone = searchParams.get('timezone') || 'UTC';

    const analytics = await getNutritionAnalytics(user.id, dateStr, timeZone);

    return NextResponse.json(analytics, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const status = error?.status || 500;
    if (status >= 500) {
      console.error('Fetch nutrition summary error:', error?.code || error?.message || 'Unexpected error');
    }
    return NextResponse.json(
      { error: status < 500 ? error.message : 'Failed to generate nutrition summary' },
      { status, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const body = await request.json();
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

    const goal = await prisma.nutritionGoal.upsert({
      where: { userId: user.id },
      update: {
        calorieTarget: calorieTarget !== undefined && calorieTarget !== null ? Number(calorieTarget) : null,
        proteinTarget: proteinTarget !== undefined && proteinTarget !== null ? Number(proteinTarget) : null,
        carbTarget: carbTarget !== undefined && carbTarget !== null ? Number(carbTarget) : null,
        fatTarget: fatTarget !== undefined && fatTarget !== null ? Number(fatTarget) : null,
        fiberTarget: fiberTarget !== undefined && fiberTarget !== null ? Number(fiberTarget) : null,
        notes: d.notes || null,
      },
      create: {
        userId: user.id,
        calorieTarget: calorieTarget !== undefined && calorieTarget !== null ? Number(calorieTarget) : 2000,
        proteinTarget: proteinTarget !== undefined && proteinTarget !== null ? Number(proteinTarget) : 60,
        carbTarget: carbTarget !== undefined && carbTarget !== null ? Number(carbTarget) : 250,
        fatTarget: fatTarget !== undefined && fatTarget !== null ? Number(fatTarget) : 60,
        fiberTarget: fiberTarget !== undefined && fiberTarget !== null ? Number(fiberTarget) : 30,
        notes: d.notes || null,
      },
    });

    return NextResponse.json({ goal: formatGoalResponse(goal) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Save nutrition goal error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to save nutrition targets' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
