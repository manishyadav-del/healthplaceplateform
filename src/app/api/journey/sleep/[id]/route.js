import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { sleepUpdateSchema } from '@/lib/validations';
import {
  normalizeSleepPayload,
  checkSleepOverlap,
  formatSleepRecord,
} from '@/lib/services/sleep';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const record = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ record: formatSleepRecord(record) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Get sleep record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`sleep:update:${user.id}`, 60, 60 * 1000);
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

    const parsed = sleepUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid sleep update data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    let normalized;
    try {
      normalized = normalizeSleepPayload(parsed.data, existing);
    } catch (calcErr) {
      return NextResponse.json({ error: calcErr.message }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const overlap = await checkSleepOverlap(user.id, normalized.bedtime, normalized.wakeTime, id);
    if (overlap) {
      return NextResponse.json(
        { error: 'Updated sleep session overlaps with an existing sleep record' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const updated = await prisma.sleepRecord.update({
      where: { id },
      data: normalized,
    });

    return NextResponse.json({ record: formatSleepRecord(updated) }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Update sleep record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`sleep:delete:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const existing = await prisma.sleepRecord.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.sleepRecord.delete({ where: { id } });

    return NextResponse.json(
      { message: 'Sleep record deleted successfully' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Delete sleep record error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PATCH = PUT;
