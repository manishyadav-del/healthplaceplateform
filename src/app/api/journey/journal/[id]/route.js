import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { journalSchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const entry = await prisma.journalEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!entry) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    return NextResponse.json({ entry });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve journal entry' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const parsed = journalSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const existing = await prisma.journalEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = parsed.data;
    if (data.entryDate) data.entryDate = new Date(data.entryDate);

    const updated = await prisma.journalEntry.update({
      where: { id },
      data,
    });

    return NextResponse.json({ entry: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update journal entry' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.journalEntry.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.journalEntry.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Journal entry removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}
