import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { medicationLogSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get('date');
    const medicineId = searchParams.get('medicineId');
    const range = searchParams.get('range') || '7d';

    const where = {
      userId: user.id, // Strict ownership check
    };

    if (medicineId) {
      where.medicineId = medicineId;
    }

    if (dateStr) {
      const startOfDay = new Date(dateStr);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(dateStr);
      endOfDay.setHours(23, 59, 59, 999);
      where.scheduledDate = { gte: startOfDay, lte: endOfDay };
    } else {
      const daysCount = range === '30d' ? 30 : 7;
      const historyStart = new Date();
      historyStart.setDate(historyStart.getDate() - (daysCount - 1));
      historyStart.setHours(0, 0, 0, 0);
      where.scheduledDate = { gte: historyStart };
    }

    const logs = await prisma.medicationLog.findMany({
      where,
      orderBy: [{ scheduledDate: 'desc' }, { scheduledTime: 'asc' }],
      include: {
        medicine: true,
      },
    });

    // Compute adherence metrics
    const eligibleDoses = logs.filter((l) => l.status !== 'PENDING');
    const takenDoses = logs.filter((l) => l.status === 'TAKEN');
    const adherenceRate =
      eligibleDoses.length > 0
        ? Math.round((takenDoses.length / eligibleDoses.length) * 100)
        : logs.length > 0
        ? Math.round((takenDoses.length / logs.length) * 100)
        : 100;

    // Fetch active medicines to show today's schedule
    const activeMedicines = await prisma.medicine.findMany({
      where: { userId: user.id, isActive: true },
    });

    return NextResponse.json(
      {
        logs,
        activeMedicines,
        adherenceRate,
        totalScheduled: logs.length,
        takenCount: takenDoses.length,
        missedCount: logs.filter((l) => l.status === 'MISSED').length,
        skippedCount: logs.filter((l) => l.status === 'SKIPPED').length,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch medication logs error:', error);
    return NextResponse.json({ error: 'Failed to retrieve medication schedule' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = medicationLogSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid medication log data' },
        { status: 400 }
      );
    }

    const { medicineId, scheduledDate, scheduledTime, takenAt, status, notes } = parsed.data;

    // Verify medicine belongs to user
    const medicine = await prisma.medicine.findFirst({
      where: { id: medicineId, userId: user.id },
    });

    if (!medicine) {
      return NextResponse.json({ error: 'Medication not found or unauthorized' }, { status: 404 });
    }

    const targetDate = new Date(scheduledDate);
    targetDate.setHours(0, 0, 0, 0);

    const log = await prisma.medicationLog.upsert({
      where: {
        userId_medicineId_scheduledDate_scheduledTime: {
          userId: user.id,
          medicineId,
          scheduledDate: targetDate,
          scheduledTime: scheduledTime || '08:00',
        },
      },
      update: {
        status,
        takenAt: status === 'TAKEN' ? (takenAt ? new Date(takenAt) : new Date()) : null,
        notes: notes || null,
      },
      create: {
        userId: user.id,
        medicineId,
        scheduledDate: targetDate,
        scheduledTime: scheduledTime || '08:00',
        status,
        takenAt: status === 'TAKEN' ? (takenAt ? new Date(takenAt) : new Date()) : null,
        notes: notes || null,
      },
      include: {
        medicine: true,
      },
    });

    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    console.error('Record medication log error:', error);
    return NextResponse.json({ error: 'Failed to log medication' }, { status: 500 });
  }
}
