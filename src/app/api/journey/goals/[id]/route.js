import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { goalSchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const goal = await prisma.healthGoal.findFirst({
      where: { id, userId: user.id },
    });

    if (!goal) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    return NextResponse.json({ goal });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve goal' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const parsed = goalSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const existing = await prisma.healthGoal.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = parsed.data;
    if (data.targetDate) data.targetDate = new Date(data.targetDate);
    if (data.isCompleted !== undefined) {
      data.completedAt = data.isCompleted ? new Date() : null;
      if (data.isCompleted) data.progress = 100;
    }

    const updated = await prisma.healthGoal.update({
      where: { id },
      data,
    });

    return NextResponse.json({ goal: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update goal' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.healthGoal.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.healthGoal.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Goal removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}
