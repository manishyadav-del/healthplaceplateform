import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { nutritionEntrySchema, nutritionQuerySchema } from '@/lib/validations';
import { resolveNutritionEntryPayload, getNutritionAnalytics } from '@/lib/services/nutrition';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`nutrition:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const parsedQuery = nutritionQuerySchema.safeParse({
      date: searchParams.get('date') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      mealCategory: searchParams.get('mealCategory') || undefined,
      mealType: searchParams.get('mealType') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      summary: searchParams.get('summary') || undefined,
      timezone: searchParams.get('timezone') || undefined,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: parsedQuery.error.errors[0]?.message || 'Invalid query parameters' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { date, from, to, mealCategory, mealType, page, limit, summary, timezone } = parsedQuery.data;

    const where = { userId: user.id };

    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      where.date = { gte: startOfDay, lte: endOfDay };
    } else if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) {
        const end = new Date(to);
        if (to.length === 10) end.setHours(23, 59, 59, 999);
        where.date.lte = end;
      }
    }

    const effectiveMeal = mealCategory || mealType;
    if (effectiveMeal) {
      if (effectiveMeal === 'SNACKS') {
        where.mealCategory = { in: ['SNACKS', 'MORNING_SNACK', 'EVENING_SNACK'] };
      } else {
        where.mealCategory = effectiveMeal;
      }
    }

    const skip = (page - 1) * limit;

    const [entries, total, analytics] = await Promise.all([
      prisma.nutritionEntry.findMany({
        where,
        orderBy: { date: 'desc' },
        skip,
        take: limit,
        include: { foodItem: true },
      }),
      prisma.nutritionEntry.count({ where }),
      summary ? getNutritionAnalytics(user.id, date, timezone) : Promise.resolve(null),
    ]);

    const response = {
      entries,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    if (analytics) {
      response.analytics = analytics;
    }

    return NextResponse.json(response, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch nutrition error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve nutrition records' },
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

    const rl = checkRateLimit(`nutrition:post:${user.id}`, 60, 60 * 1000);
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

    const parsed = nutritionEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid nutrition entry' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const resolvedData = await resolveNutritionEntryPayload(user.id, parsed.data);

    const entry = await prisma.nutritionEntry.create({
      data: {
        userId: user.id,
        ...resolvedData,
      },
    });

    return NextResponse.json({ entry }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    const status = error?.status || 500;
    if (status >= 500) {
      console.error('Create nutrition entry error:', error?.code || error?.message || 'Unexpected error');
    }
    return NextResponse.json(
      { error: status < 500 ? error.message : 'Failed to record meal' },
      { status, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'nutrition', route: '/api/journey/nutrition' });
export const POST = withMonitoring(handlePOST, { module: 'nutrition', route: '/api/journey/nutrition' });
