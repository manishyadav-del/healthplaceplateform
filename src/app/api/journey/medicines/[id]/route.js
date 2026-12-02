import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { medicineSchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const { id } = await params;
    const medicine = await prisma.medicine.findFirst({
      where: { id, userId: user.id },
    });

    if (!medicine) return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    return NextResponse.json({ medicine }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve medicine record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const rl = checkRateLimit(`medicines:update:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const body = await request.json();
    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
    }

    const parsed = medicineSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.medicine.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const data = { ...parsed.data };
    if (data.startDate) data.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) data.endDate = data.endDate ? new Date(data.endDate) : null;

    const updated = await prisma.medicine.update({
      where: { id },
      data,
    });

    return NextResponse.json({ medicine: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update medicine record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const { id } = await params;
    const existing = await prisma.medicine.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.medicine.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Medicine record removed' }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PATCH = PUT;
