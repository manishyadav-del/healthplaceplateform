import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sleepRecordSchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const record = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ record });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve record' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const parsed = sleepRecordSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const existing = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = { ...parsed.data };
    if (data.bedtime || data.wakeTime) {
      const start = new Date(data.bedtime || existing.bedtime);
      let end = new Date(data.wakeTime || existing.wakeTime);
      let diffMs = end.getTime() - start.getTime();
      if (diffMs < 0) {
        end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
        diffMs = end.getTime() - start.getTime();
      }
      data.bedtime = start;
      data.wakeTime = end;
      data.durationMinutes = Math.round(diffMs / (1000 * 60));
    }

    if (data.nightAwakenings !== undefined) data.nightAwakenings = Number(data.nightAwakenings);
    if (data.date) data.date = new Date(data.date);

    const updated = await prisma.sleepRecord.update({
      where: { id },
      data,
    });

    return NextResponse.json({ record: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.sleepRecord.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Sleep record deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}

export const PATCH = PUT;
