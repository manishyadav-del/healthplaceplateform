import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { waterUpdateSchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const entry = await prisma.waterIntake.findFirst({
      where: { id, userId: user.id },
    });

    if (!entry) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ entry }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Get water record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`water:update:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;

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

    const parsed = waterUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.waterIntake.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const d = parsed.data;
    const updateData = {};
    if (d.amountMl !== undefined) updateData.amountMl = Number(d.amountMl);
    if (d.beverageType !== undefined) updateData.beverageType = d.beverageType;
    if (d.consumedAt || d.date) updateData.date = new Date(d.consumedAt || d.date);
    if (d.notes !== undefined) updateData.notes = d.notes || null;

    const updated = await prisma.waterIntake.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ entry: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Update water record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`water:delete:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const existing = await prisma.waterIntake.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.waterIntake.delete({ where: { id } });

    return NextResponse.json({ message: 'Water record deleted' }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Delete water record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PATCH = PUT;
