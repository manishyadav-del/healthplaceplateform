import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { foodItemSchema, foodQuerySchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`foods:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const parsedQuery = foodQuerySchema.safeParse({
      search: searchParams.get('search') || undefined,
      category: searchParams.get('category') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: parsedQuery.error.errors[0]?.message || 'Invalid query parameters' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { search, category, page, limit, sortBy, sortOrder } = parsedQuery.data;

    const where = {
      OR: [
        { isVerified: true },
        { userId: user.id }, // User's private custom foods
      ],
    };

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (search && search.trim()) {
      where.name = { contains: search.trim(), mode: 'insensitive' };
    }

    const skip = (page - 1) * limit;
    const orderBy = [{ isVerified: 'desc' }, { [sortBy]: sortOrder }];

    const [foods, total] = await Promise.all([
      prisma.foodItem.findMany({ where, orderBy, skip, take: limit }),
      prisma.foodItem.count({ where }),
    ]);

    return NextResponse.json(
      {
        foods,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Fetch foods error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve food items' },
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

    const rl = checkRateLimit(`foods:post:${user.id}`, 40, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
      delete body.isVerified;
    }

    const parsed = foodItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid food data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const d = parsed.data;
    const food = await prisma.foodItem.create({
      data: {
        userId: user.id,
        name: d.name.trim(),
        description: d.description?.trim() || null,
        category: d.category?.trim() || 'Snacks',
        servingUnit: d.servingUnit.trim(),
        servingSize: Number(d.servingSize) || 1,
        referenceQuantity: Number(d.referenceQuantity) || 1,
        referenceUnit: d.referenceUnit || 'serving',
        servingWeightGrams: d.servingWeightGrams ? Number(d.servingWeightGrams) : null,
        calories: Number(d.calories),
        protein: Number(d.protein),
        carbohydrates: Number(d.carbohydrates),
        fat: Number(d.fat ?? d.fats),
        fiber: Number(d.fiber ?? d.fibre ?? 0),
        source: d.source?.trim() || 'User Custom',
        isVerified: false,
      },
    });

    return NextResponse.json({ food }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Create food error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to save custom food item' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
