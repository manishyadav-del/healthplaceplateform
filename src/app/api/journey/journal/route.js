import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { journalSchema } from '@/lib/validations';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const mood = searchParams.get('mood');

    const where = { userId: user.id };
    if (mood) {
      where.mood = mood;
    }

    const entries = await prisma.journalEntry.findMany({
      where,
      orderBy: { entryDate: 'desc' },
    });

    return NextResponse.json({ entries });
  } catch (error) {
    console.error('Fetch journal error:', error);
    return NextResponse.json({ error: 'Failed to retrieve journal entries' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = journalSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid journal entry' },
        { status: 400 }
      );
    }

    const { title, entryDate, mood, content, wellnessNotes, visibility } = parsed.data;

    const entry = await prisma.journalEntry.create({
      data: {
        userId: user.id,
        title,
        entryDate: new Date(entryDate),
        mood,
        content,
        wellnessNotes: wellnessNotes || null,
        visibility: visibility || 'PRIVATE',
      },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error('Create journal error:', error);
    return NextResponse.json({ error: 'Failed to record journal entry' }, { status: 500 });
  }
}
