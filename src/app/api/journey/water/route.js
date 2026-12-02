import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { waterIntakeSchema, hydrationGoalSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    const range = searchParams.get('range') || '7d'; // 7d or 30d

    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch user's hydration goal
    const goal = await prisma.hydrationGoal.findUnique({
      where: { userId: user.id },
    });

    // Today's entries
    const todayEntries = await prisma.waterIntake.findMany({
      where: {
        userId: user.id,
        date: { gte: startOfDay, lte: endOfDay },
      },
      orderBy: { date: 'desc' },
    });

    const todayTotal = todayEntries.reduce((sum, item) => sum + item.amountMl, 0);

    // Fetch range history (e.g. 7 days or 30 days)
    const daysCount = range === '30d' ? 30 : 7;
    const historyStart = new Date(startOfDay);
    historyStart.setDate(historyStart.getDate() - (daysCount - 1));

    const rangeEntries = await prisma.waterIntake.findMany({
      where: {
        userId: user.id,
        date: { gte: historyStart, lte: endOfDay },
      },
      orderBy: { date: 'asc' },
    });

    const dayMap = {};
    for (let i = 0; i < daysCount; i++) {
      const d = new Date(historyStart);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dayMap[key] = {
        date: key,
        displayDate: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        totalMl: 0,
      };
    }

    rangeEntries.forEach((entry) => {
      const key = new Date(entry.date).toISOString().split('T')[0];
      if (dayMap[key]) {
        dayMap[key].totalMl += entry.amountMl;
      }
    });

    const history = Object.values(dayMap);

    return NextResponse.json(
      {
        date: targetDate.toISOString().split('T')[0],
        todayTotal,
        todayEntries,
        goal: goal || { dailyTargetMl: 2000, isDisabled: false, notes: null },
        history,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch water error:', error);
    return NextResponse.json({ error: 'Failed to retrieve hydration records' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();

    // Check if updating hydration goal
    if (body.action === 'SET_GOAL') {
      const parsed = hydrationGoalSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.errors[0]?.message || 'Invalid goal data' },
          { status: 400 }
        );
      }
      const { dailyTargetMl, isDisabled, notes } = parsed.data;
      const goal = await prisma.hydrationGoal.upsert({
        where: { userId: user.id },
        update: {
          dailyTargetMl: Number(dailyTargetMl),
          isDisabled: Boolean(isDisabled),
          notes: notes || null,
        },
        create: {
          userId: user.id,
          dailyTargetMl: Number(dailyTargetMl) || 2000,
          isDisabled: Boolean(isDisabled),
          notes: notes || null,
        },
      });
      return NextResponse.json({ goal });
    }

    // Otherwise log water intake
    const parsed = waterIntakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid water intake data' },
        { status: 400 }
      );
    }

    const { amountMl, beverageType, date, notes } = parsed.data;

    const entry = await prisma.waterIntake.create({
      data: {
        userId: user.id,
        amountMl: Number(amountMl),
        beverageType: beverageType || 'WATER',
        date: new Date(date),
        notes: notes || null,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error('Log water error:', error);
    return NextResponse.json({ error: 'Failed to log water intake' }, { status: 500 });
  }
}
