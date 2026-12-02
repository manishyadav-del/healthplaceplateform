import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { appointmentSchema } from '@/lib/validations';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where = { userId: user.id };
    if (status) {
      where.followUpStatus = status;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      orderBy: { appointmentDate: 'desc' },
    });

    return NextResponse.json({ appointments });
  } catch (error) {
    console.error('Fetch appointments error:', error);
    return NextResponse.json({ error: 'Failed to retrieve appointments' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = appointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid appointment data' },
        { status: 400 }
      );
    }

    const { doctorName, clinicOrHospital, appointmentDate, appointmentTime, reason, notes, followUpStatus, visibility } = parsed.data;

    const appointment = await prisma.appointment.create({
      data: {
        userId: user.id,
        doctorName,
        clinicOrHospital,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        reason,
        notes: notes || null,
        followUpStatus: followUpStatus || 'SCHEDULED',
        visibility: visibility || 'PRIVATE',
      },
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    console.error('Create appointment error:', error);
    return NextResponse.json({ error: 'Failed to record appointment' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'appointments', route: '/api/journey/appointments' });
export const POST = withMonitoring(handlePOST, { module: 'appointments', route: '/api/journey/appointments' });
