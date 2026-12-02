import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { nutritionEntrySchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const mealCategory = searchParams.get('mealCategory');

    const where = {
      userId: user.id,
    };

    if (dateStr) {
      const startOfDay = new Date(dateStr);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(dateStr);
      endOfDay.setHours(23, 59, 59, 999);
      where.date = { gte: startOfDay, lte: endOfDay };
    } else if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    }

    if (mealCategory) {
      where.mealCategory = mealCategory;
    }

    const entries = await prisma.nutritionEntry.findMany({
      where,
      orderBy: { date: 'desc' },
      include: {
        foodItem: true,
      },
    });

    return NextResponse.json(
      { entries },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch nutrition error:', error);
    return NextResponse.json({ error: 'Failed to retrieve nutrition records' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = nutritionEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid nutrition entry' },
        { status: 400 }
      );
    }

    const {
      foodItemId,
      foodName,
      quantity,
      servingUnit,
      mealCategory,
      calories,
      protein,
      carbohydrates,
      fat,
      fiber,
      date,
      notes,
    } = parsed.data;

    const entry = await prisma.nutritionEntry.create({
      data: {
        userId: user.id,
        foodItemId: foodItemId || null,
        foodName,
        quantity: Number(quantity) || 1,
        servingUnit,
        mealCategory,
        calories: Number(calories),
        protein: Number(protein),
        carbohydrates: Number(carbohydrates),
        fat: Number(fat),
        fiber: Number(fiber) || 0,
        date: new Date(date),
        notes: notes || null,
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error('Create nutrition entry error:', error);
    return NextResponse.json({ error: 'Failed to record meal' }, { status: 500 });
  }
}
