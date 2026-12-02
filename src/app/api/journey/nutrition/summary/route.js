import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { nutritionGoalSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');

    const targetDate = dateStr ? new Date(dateStr) : new Date();
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch user's nutrition goal
    const goal = await prisma.nutritionGoal.findUnique({
      where: { userId: user.id },
    });

    // Fetch entries for the target date
    const dayEntries = await prisma.nutritionEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: startOfDay, lte: endOfDay },
      },
    });

    // Calculate totals
    const totals = dayEntries.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: Math.round((acc.protein + item.protein) * 10) / 10,
        carbohydrates: Math.round((acc.carbohydrates + item.carbohydrates) * 10) / 10,
        fat: Math.round((acc.fat + item.fat) * 10) / 10,
        fiber: Math.round((acc.fiber + item.fiber) * 10) / 10,
      }),
      { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 }
    );

    // Calculate meal breakdown
    const mealBreakdown = {
      BREAKFAST: { calories: 0, protein: 0, items: [] },
      MORNING_SNACK: { calories: 0, protein: 0, items: [] },
      LUNCH: { calories: 0, protein: 0, items: [] },
      EVENING_SNACK: { calories: 0, protein: 0, items: [] },
      DINNER: { calories: 0, protein: 0, items: [] },
      OTHER: { calories: 0, protein: 0, items: [] },
    };

    dayEntries.forEach((entry) => {
      const cat = mealBreakdown[entry.mealCategory] ? entry.mealCategory : 'OTHER';
      mealBreakdown[cat].calories += entry.calories;
      mealBreakdown[cat].protein = Math.round((mealBreakdown[cat].protein + entry.protein) * 10) / 10;
      mealBreakdown[cat].items.push(entry);
    });

    // Fetch past 7 days trend
    const sevenDaysAgo = new Date(startOfDay);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

    const pastWeekEntries = await prisma.nutritionEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: sevenDaysAgo, lte: endOfDay },
      },
      orderBy: { date: 'asc' },
    });

    const dayMap = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      dayMap[key] = {
        date: key,
        displayDate: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
      };
    }

    pastWeekEntries.forEach((entry) => {
      const key = new Date(entry.date).toISOString().split('T')[0];
      if (dayMap[key]) {
        dayMap[key].calories += entry.calories;
        dayMap[key].protein = Math.round((dayMap[key].protein + entry.protein) * 10) / 10;
        dayMap[key].carbohydrates = Math.round((dayMap[key].carbohydrates + entry.carbohydrates) * 10) / 10;
        dayMap[key].fat = Math.round((dayMap[key].fat + entry.fat) * 10) / 10;
        dayMap[key].fiber = Math.round((dayMap[key].fiber + entry.fiber) * 10) / 10;
      }
    });

    const history = Object.values(dayMap);

    return NextResponse.json(
      {
        date: targetDate.toISOString().split('T')[0],
        totals,
        mealBreakdown,
        goal: goal || {
          calorieTarget: 2000,
          proteinTarget: 60,
          carbTarget: 250,
          fatTarget: 60,
          fiberTarget: 30,
        },
        history,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch nutrition summary error:', error);
    return NextResponse.json({ error: 'Failed to generate nutrition summary' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = nutritionGoalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid nutrition goal' },
        { status: 400 }
      );
    }

    const { calorieTarget, proteinTarget, carbTarget, fatTarget, fiberTarget, notes } = parsed.data;

    const goal = await prisma.nutritionGoal.upsert({
      where: { userId: user.id },
      update: {
        calorieTarget: calorieTarget !== undefined ? Number(calorieTarget) : null,
        proteinTarget: proteinTarget !== undefined ? Number(proteinTarget) : null,
        carbTarget: carbTarget !== undefined ? Number(carbTarget) : null,
        fatTarget: fatTarget !== undefined ? Number(fatTarget) : null,
        fiberTarget: fiberTarget !== undefined ? Number(fiberTarget) : null,
        notes: notes || null,
      },
      create: {
        userId: user.id,
        calorieTarget: calorieTarget !== undefined ? Number(calorieTarget) : 2000,
        proteinTarget: proteinTarget !== undefined ? Number(proteinTarget) : 60,
        carbTarget: carbTarget !== undefined ? Number(carbTarget) : 250,
        fatTarget: fatTarget !== undefined ? Number(fatTarget) : 60,
        fiberTarget: fiberTarget !== undefined ? Number(fiberTarget) : 30,
        notes: notes || null,
      },
    });

    return NextResponse.json({ goal });
  } catch (error) {
    console.error('Save nutrition goal error:', error);
    return NextResponse.json({ error: 'Failed to save nutrition targets' }, { status: 500 });
  }
}
