import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { sleepRecordSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '7d'; // 7d or 30d
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const where = {
      userId: user.id, // Strict ownership isolation
    };

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(from);
      if (to) where.date.lte = new Date(to);
    } else {
      const daysCount = range === '30d' ? 30 : 7;
      const historyStart = new Date();
      historyStart.setDate(historyStart.getDate() - (daysCount - 1));
      historyStart.setHours(0, 0, 0, 0);
      where.date = { gte: historyStart };
    }

    const records = await prisma.sleepRecord.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    // Compute metrics
    const totalMinutes = records.reduce((sum, r) => sum + r.durationMinutes, 0);
    const averageMinutes = records.length > 0 ? Math.round(totalMinutes / records.length) : 0;
    const averageHours = (averageMinutes / 60).toFixed(1);

    const qualityCounts = {
      EXCELLENT: 0,
      GOOD: 0,
      AVERAGE: 0,
      POOR: 0,
      VERY_POOR: 0,
    };

    records.forEach((r) => {
      if (qualityCounts[r.quality] !== undefined) {
        qualityCounts[r.quality]++;
      }
    });

    return NextResponse.json(
      {
        records,
        averageMinutes,
        averageHours,
        totalLogs: records.length,
        qualityCounts,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch sleep error:', error);
    return NextResponse.json({ error: 'Failed to retrieve sleep records' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = sleepRecordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid sleep data' },
        { status: 400 }
      );
    }

    const { bedtime, wakeTime, quality, nightAwakenings, isNap, date, notes } = parsed.data;

    const start = new Date(bedtime);
    let end = new Date(wakeTime);

    // Calculate sleep duration, handling midnight crossing
    let diffMs = end.getTime() - start.getTime();
    if (diffMs < 0) {
      // If wake time is earlier than bedtime on the clock, wake up was next day
      end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
      diffMs = end.getTime() - start.getTime();
    }

    const durationMinutes = Math.round(diffMs / (1000 * 60));

    // Prevent overlapping sleep entries for the same user
    const overlap = await prisma.sleepRecord.findFirst({
      where: {
        userId: user.id,
        bedtime: { lt: end },
        wakeTime: { gt: start },
      },
    });

    if (overlap) {
      return NextResponse.json(
        { error: 'A sleep record already exists that overlaps with this time period' },
        { status: 400 }
      );
    }

    const record = await prisma.sleepRecord.create({
      data: {
        userId: user.id,
        bedtime: start,
        wakeTime: end,
        durationMinutes,
        quality,
        nightAwakenings: Number(nightAwakenings) || 0,
        isNap: Boolean(isNap),
        date: new Date(date),
        notes: notes || null,
      },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    console.error('Create sleep record error:', error);
    return NextResponse.json({ error: 'Failed to record sleep session' }, { status: 500 });
  }
}
