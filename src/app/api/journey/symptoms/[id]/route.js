import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { symptomSchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const symptom = await prisma.symptom.findFirst({
      where: { id, userId: user.id }, // Ownership isolation
    });

    if (!symptom) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    return NextResponse.json({ symptom });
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
    const parsed = symptomSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    // Verify ownership
    const existing = await prisma.symptom.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = parsed.data;
    if (data.onsetDate) data.onsetDate = new Date(data.onsetDate);
    if (data.endDate) data.endDate = new Date(data.endDate);

    const updated = await prisma.symptom.update({
      where: { id },
      data,
    });

    return NextResponse.json({ symptom: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update symptom' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.symptom.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.symptom.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Symptom record removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete symptom' }, { status: 500 });
  }
}
