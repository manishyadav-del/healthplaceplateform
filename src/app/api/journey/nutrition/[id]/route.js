import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { nutritionUpdateSchema } from '@/lib/validations';
import { resolveNutritionEntryPayload } from '@/lib/services/nutrition';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const entry = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
      include: { foodItem: true },
    });

    if (!entry) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ entry }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Get nutrition entry error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`nutrition:update:${user.id}`, 60, 60 * 1000);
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

    const parsed = nutritionUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const resolved = await resolveNutritionEntryPayload(user.id, parsed.data, existing);

    const updated = await prisma.nutritionEntry.update({
      where: { id },
      data: resolved,
    });

    return NextResponse.json({ entry: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    const status = error?.status || 500;
    if (status >= 500) {
      console.error('Update nutrition entry error:', error?.code || error?.message || 'Unexpected error');
    }
    return NextResponse.json(
      { error: status < 500 ? error.message : 'Failed to update record' },
      { status, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`nutrition:delete:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const existing = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.nutritionEntry.delete({ where: { id } });

    return NextResponse.json(
      { message: 'Nutrition entry deleted successfully' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Delete nutrition entry error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PATCH = PUT;
