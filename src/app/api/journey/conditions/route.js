import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { userConditionCreateSchema } from '@/lib/validations';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const conditions = await prisma.userCondition.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        conditionId: true,
        diagnosedYear: true,
        status: true,
        isPublicOnProfile: true,
        createdAt: true,
        updatedAt: true,
        condition: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            description: true,
          },
        },
      },
    });

    return NextResponse.json({ conditions }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch user conditions error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to load your health conditions' },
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

    const rl = checkRateLimit(`journey:conditions:${user.id}`, 30, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json().catch(() => ({}));
    const parsed = userConditionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid condition input' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { conditionId, diagnosedYear, status } = parsed.data;

    const conditionExists = await prisma.condition.findUnique({
      where: { id: conditionId },
      select: { id: true },
    });
    if (!conditionExists) {
      return NextResponse.json(
        { error: 'Selected condition not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.userCondition.findUnique({
      where: { userId_conditionId: { userId: user.id, conditionId } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'This condition is already in your My Health list.' },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }

    // Privacy default: newly added conditions are ALWAYS private (isPublicOnProfile: false)
    const created = await prisma.userCondition.create({
      data: {
        userId: user.id,
        conditionId,
        diagnosedYear: diagnosedYear ?? null,
        status: status || null,
        isPublicOnProfile: false,
      },
      select: {
        id: true,
        conditionId: true,
        diagnosedYear: true,
        status: true,
        isPublicOnProfile: true,
        createdAt: true,
        updatedAt: true,
        condition: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            description: true,
          },
        },
      },
    });

    return NextResponse.json({ condition: created }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Create user condition error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to add condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'journey', route: '/api/journey/conditions' });
export const POST = withMonitoring(handlePOST, { module: 'journey', route: '/api/journey/conditions' });
