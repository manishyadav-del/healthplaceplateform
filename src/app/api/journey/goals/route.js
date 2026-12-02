import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { goalSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const completed = searchParams.get('completed');

    const where = { userId: user.id };
    if (completed === 'true') {
      where.isCompleted = true;
    } else if (completed === 'false') {
      where.isCompleted = false;
    }

    const goals = await prisma.healthGoal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ goals });
  } catch (error) {
    console.error('Fetch goals error:', error);
    return NextResponse.json({ error: 'Failed to retrieve goals' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = goalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid goal data' },
        { status: 400 }
      );
    }

    const { title, description, category, targetDate, progress, isCompleted, visibility } = parsed.data;

    const goal = await prisma.healthGoal.create({
      data: {
        userId: user.id,
        title,
        description: description || null,
        category,
        targetDate: targetDate ? new Date(targetDate) : null,
        progress: progress || 0,
        isCompleted: isCompleted || false,
        completedAt: isCompleted ? new Date() : null,
        visibility: visibility || 'PRIVATE',
      },
    });

    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    console.error('Create goal error:', error);
    return NextResponse.json({ error: 'Failed to create goal' }, { status: 500 });
  }
}
