import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { symptomSchema } from '@/lib/validations';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const severity = searchParams.get('severity');
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const where = {
      userId: user.id, // Strict ownership check
    };

    if (severity) {
      where.severity = severity;
    }
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { bodyLocation: { contains: search, mode: 'insensitive' } },
        { triggers: { contains: search, mode: 'insensitive' } },
      ];
    }

    const symptoms = await prisma.symptom.findMany({
      where,
      orderBy: { onsetDate: 'desc' },
    });

    return NextResponse.json(
      { symptoms },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch symptoms error:', error);
    return NextResponse.json({ error: 'Failed to retrieve symptoms' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = symptomSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid symptom entry' },
        { status: 400 }
      );
    }

    const {
      name,
      description,
      severity,
      severityScore,
      bodyLocation,
      onsetDate,
      endDate,
      duration,
      frequency,
      triggers,
      status,
      notes,
      visibility,
    } = parsed.data;

    const symptom = await prisma.symptom.create({
      data: {
        userId: user.id, // Strictly isolated to owner
        name,
        description: description || null,
        severity,
        severityScore: severityScore !== undefined && severityScore !== null ? Number(severityScore) : 5,
        bodyLocation: bodyLocation || null,
        onsetDate: new Date(onsetDate),
        endDate: endDate ? new Date(endDate) : null,
        duration: duration || null,
        frequency: frequency || null,
        triggers: triggers || null,
        status: status || 'ACTIVE',
        notes: notes || null,
        visibility: visibility || 'PRIVATE',
      },
    });

    return NextResponse.json({ symptom }, { status: 201 });
  } catch (error) {
    console.error('Create symptom error:', error);
    return NextResponse.json({ error: 'Failed to log symptom' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'symptoms', route: '/api/journey/symptoms' });
export const POST = withMonitoring(handlePOST, { module: 'symptoms', route: '/api/journey/symptoms' });
