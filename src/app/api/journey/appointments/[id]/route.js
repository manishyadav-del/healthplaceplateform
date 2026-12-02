import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { appointmentSchema } from '@/lib/validations';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const appointment = await prisma.appointment.findFirst({
      where: { id, userId: user.id },
    });

    if (!appointment) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    return NextResponse.json({ appointment });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve appointment' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const body = await request.json();
    const parsed = appointmentSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const existing = await prisma.appointment.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    const data = parsed.data;
    if (data.appointmentDate) data.appointmentDate = new Date(data.appointmentDate);

    const updated = await prisma.appointment.update({
      where: { id },
      data,
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update appointment' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const existing = await prisma.appointment.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404 });
    }

    await prisma.appointment.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Appointment record removed' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500 });
  }
}
