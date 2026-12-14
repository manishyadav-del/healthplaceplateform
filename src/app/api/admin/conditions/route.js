import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { logAuditEvent } from '@/lib/audit';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const conditionInputSchema = z.object({
  name: z.string().trim().min(2, 'Condition name must be at least 2 characters').max(120),
  category: z.string().trim().min(2, 'Category is required').max(80),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
});

function toSlug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q')?.trim();
    const category = searchParams.get('category')?.trim();

    const where = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (category && category !== 'ALL') {
      where.category = category;
    }

    const conditions = await prisma.condition.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        description: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ conditions }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Admin Conditions GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load conditions' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const body = await request.json();
    const parsed = conditionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid condition data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const baseSlug = toSlug(parsed.data.name) || `condition-${Date.now()}`;
    const existingSlug = await prisma.condition.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const condition = await prisma.condition.create({
      data: {
        name: parsed.data.name,
        slug,
        category: parsed.data.category,
        description: parsed.data.description,
      },
    });

    await logAuditEvent({
      actorId: user.id,
      action: 'CREATE_CONDITION',
      targetType: 'CONDITION',
      targetId: condition.id,
      metadata: { name: condition.name, category: condition.category },
    });

    return NextResponse.json({ condition }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Admin Conditions POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PATCH(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const body = await request.json();
    const id = body?.id;
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { error: 'Condition ID is required' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const parsed = conditionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid condition data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const condition = await prisma.condition.update({
      where: { id },
      data: {
        name: parsed.data.name,
        category: parsed.data.category,
        description: parsed.data.description,
      },
    });

    await logAuditEvent({
      actorId: user.id,
      action: 'UPDATE_CONDITION',
      targetType: 'CONDITION',
      targetId: condition.id,
      metadata: { name: condition.name, category: condition.category },
    });

    return NextResponse.json({ condition }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Admin Conditions PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json(
        { error: 'Condition ID is required' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const deleted = await prisma.condition.delete({ where: { id } });

    await logAuditEvent({
      actorId: user.id,
      action: 'DELETE_CONDITION',
      targetType: 'CONDITION',
      targetId: id,
      metadata: { name: deleted.name },
    });

    return NextResponse.json({ deleted: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Admin Conditions DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete condition' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
