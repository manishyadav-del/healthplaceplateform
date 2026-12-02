import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { foodItemSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const category = searchParams.get('category');

    const where = {
      OR: [
        { isVerified: true },
        { userId: user.id }, // User's custom foods
      ],
    };

    if (category) {
      where.category = category;
    }

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    const foods = await prisma.foodItem.findMany({
      where,
      orderBy: [{ isVerified: 'desc' }, { name: 'asc' }],
    });

    return NextResponse.json(
      { foods },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch foods error:', error);
    return NextResponse.json({ error: 'Failed to retrieve food items' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = foodItemSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid food data' },
        { status: 400 }
      );
    }

    const { name, category, servingUnit, servingSize, calories, protein, carbohydrates, fat, fiber } = parsed.data;

    const food = await prisma.foodItem.create({
      data: {
        userId: user.id,
        name,
        category: category || null,
        servingUnit,
        servingSize: Number(servingSize) || 1,
        calories: Number(calories),
        protein: Number(protein),
        carbohydrates: Number(carbohydrates),
        fat: Number(fat),
        fiber: Number(fiber) || 0,
        isVerified: false,
      },
    });

    return NextResponse.json({ food }, { status: 201 });
  } catch (error) {
    console.error('Create food error:', error);
    return NextResponse.json({ error: 'Failed to save custom food item' }, { status: 500 });
  }
}
