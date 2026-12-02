import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { medicineSchema } from '@/lib/validations';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active');

    const where = { userId: user.id };
    if (activeOnly === 'true') {
      where.isActive = true;
    }

    const medicines = await prisma.medicine.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ medicines });
  } catch (error) {
    console.error('Fetch medicines error:', error);
    return NextResponse.json({ error: 'Failed to retrieve medicines' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = medicineSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid medicine data' },
        { status: 400 }
      );
    }

    const {
      name,
      purpose,
      dosage,
      frequency,
      scheduledTimes,
      prescribingDoctor,
      startDate,
      endDate,
      sideEffects,
      notes,
      isActive,
      visibility,
    } = parsed.data;

    const medicine = await prisma.medicine.create({
      data: {
        userId: user.id,
        name,
        purpose,
        dosage,
        frequency: frequency || null,
        scheduledTimes: scheduledTimes || null,
        prescribingDoctor: prescribingDoctor || null,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        sideEffects: sideEffects || null,
        notes: notes || null,
        isActive: isActive !== undefined ? isActive : true,
        visibility: visibility || 'PRIVATE',
      },
    });

    return NextResponse.json({ medicine }, { status: 201 });
  } catch (error) {
    console.error('Create medicine error:', error);
    return NextResponse.json({ error: 'Failed to record medication' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'medicines', route: '/api/journey/medicines' });
export const POST = withMonitoring(handlePOST, { module: 'medicines', route: '/api/journey/medicines' });
