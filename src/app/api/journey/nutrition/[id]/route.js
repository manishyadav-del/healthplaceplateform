import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { nutritionEntrySchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const entry = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
      include: { foodItem: true },
    });

    if (!entry) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ entry });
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
    const parsed = nutritionEntrySchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const existing = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = { ...parsed.data };
    if (data.quantity !== undefined) data.quantity = Number(data.quantity);
    if (data.calories !== undefined) data.calories = Number(data.calories);
    if (data.protein !== undefined) data.protein = Number(data.protein);
    if (data.carbohydrates !== undefined) data.carbohydrates = Number(data.carbohydrates);
    if (data.fat !== undefined) data.fat = Number(data.fat);
    if (data.fiber !== undefined) data.fiber = Number(data.fiber);
    if (data.date) data.date = new Date(data.date);

    const updated = await prisma.nutritionEntry.update({
      where: { id },
      data,
    });

    return NextResponse.json({ entry: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.nutritionEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.nutritionEntry.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Nutrition entry deleted successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}

export const PATCH = PUT;
