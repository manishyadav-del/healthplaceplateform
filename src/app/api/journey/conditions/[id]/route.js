import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { userConditionUpdateSchema } from '@/lib/validations';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handlePATCH(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const existing = await prisma.userCondition.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Condition record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }
    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const body = await request.json().catch(() => ({}));
    const parsed = userConditionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid update data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const updated = await prisma.userCondition.update({
      where: { id },
      data: {
        ...(parsed.data.diagnosedYear !== undefined ? { diagnosedYear: parsed.data.diagnosedYear } : {}),
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.isPublicOnProfile !== undefined ? { isPublicOnProfile: parsed.data.isPublicOnProfile } : {}),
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

    return NextResponse.json({ condition: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Update user condition error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to update condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function handleDELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const existing = await prisma.userCondition.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Condition record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }
    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    await prisma.userCondition.delete({ where: { id } });
    return NextResponse.json({ deleted: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Delete user condition error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to remove condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const PATCH = withMonitoring(handlePATCH, { module: 'journey', route: '/api/journey/conditions/[id]' });
export const DELETE = withMonitoring(handleDELETE, { module: 'journey', route: '/api/journey/conditions/[id]' });
