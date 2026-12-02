import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { foodUpdateSchema } from '@/lib/validations';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const food = await prisma.foodItem.findFirst({
      where: {
        id,
        OR: [{ isVerified: true }, { userId: user.id }],
      },
    });

    if (!food) {
      return NextResponse.json({ error: 'Food item not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ food }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Get food error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve food item' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`foods:update:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const existing = await prisma.foodItem.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'Food item not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    if (existing.isVerified) {
      return NextResponse.json(
        { error: 'Verified shared food items cannot be modified' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Food item not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
      delete body.isVerified;
    }

    const parsed = foodUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid food update data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const d = parsed.data;
    const updateData = {};
    if (d.name !== undefined) updateData.name = d.name.trim();
    if (d.description !== undefined) updateData.description = d.description ? d.description.trim() : null;
    if (d.category !== undefined) updateData.category = d.category ? d.category.trim() : null;
    if (d.servingUnit !== undefined) updateData.servingUnit = d.servingUnit.trim();
    if (d.servingSize !== undefined) updateData.servingSize = Number(d.servingSize);
    if (d.referenceQuantity !== undefined) updateData.referenceQuantity = Number(d.referenceQuantity);
    if (d.referenceUnit !== undefined) updateData.referenceUnit = d.referenceUnit;
    if (d.servingWeightGrams !== undefined) updateData.servingWeightGrams = d.servingWeightGrams ? Number(d.servingWeightGrams) : null;
    if (d.calories !== undefined) updateData.calories = Number(d.calories);
    if (d.protein !== undefined) updateData.protein = Number(d.protein);
    if (d.carbohydrates !== undefined) updateData.carbohydrates = Number(d.carbohydrates);
    if (d.fat !== undefined || d.fats !== undefined) updateData.fat = Number(d.fat ?? d.fats);
    if (d.fiber !== undefined || d.fibre !== undefined) updateData.fiber = Number(d.fiber ?? d.fibre);
    if (d.source !== undefined) updateData.source = d.source ? d.source.trim() : null;

    const food = await prisma.foodItem.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ food }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Update food error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to update custom food' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PUT = PATCH;

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`foods:delete:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { id } = await params;
    const existing = await prisma.foodItem.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: 'Food item not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    if (existing.isVerified) {
      return NextResponse.json(
        { error: 'Verified shared food items cannot be deleted' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    if (existing.userId !== user.id) {
      return NextResponse.json({ error: 'Food item not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    // NutritionEntry.foodItem uses onDelete: SetNull, preserving all historical snapshots
    await prisma.foodItem.delete({ where: { id } });

    return NextResponse.json(
      { message: 'Custom food deleted while preserving historical meal snapshots' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Delete food error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to delete custom food' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
