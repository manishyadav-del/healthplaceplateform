import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { measurementUpdateSchema, validateMeasurementIntegrity } from '@/lib/validations';
import { normalizeMeasurementPayload } from '@/lib/services/measurements';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

function isValidRecordId(id) {
  return typeof id === 'string' && id.trim().length > 0 && id.length <= 100;
}

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`measurements:item:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    const { id } = await params;
    if (!isValidRecordId(id)) {
      return NextResponse.json({ error: 'Invalid measurement ID' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const measurement = await prisma.healthMeasurement.findFirst({
      where: { id, userId: user.id }, // Strict ownership isolation
    });

    if (!measurement) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ measurement }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Get measurement error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`measurements:update:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    const { id } = await params;
    if (!isValidRecordId(id)) {
      return NextResponse.json({ error: 'Invalid measurement ID' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
    }

    const parsed = measurementUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid measurement data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.healthMeasurement.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const mergedForValidation = {
      type: parsed.data.type ?? existing.type,
      unit: parsed.data.unit ?? existing.unit,
      value: parsed.data.value ?? existing.value,
      secondaryValue: parsed.data.secondaryValue ?? parsed.data.diastolic ?? existing.secondaryValue ?? existing.diastolic,
      systolic: parsed.data.systolic ?? (parsed.data.value ?? existing.systolic),
      diastolic: parsed.data.diastolic ?? parsed.data.secondaryValue ?? existing.diastolic,
    };

    const integrityErr = validateMeasurementIntegrity(mergedForValidation, existing.type);
    if (integrityErr) {
      return NextResponse.json({ error: integrityErr }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const normalized = normalizeMeasurementPayload(parsed.data, existing);

    const updated = await prisma.healthMeasurement.update({
      where: { id },
      data: normalized,
    });

    return NextResponse.json({ measurement: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Update measurement error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to update record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`measurements:delete:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    const { id } = await params;
    if (!isValidRecordId(id)) {
      return NextResponse.json({ error: 'Invalid measurement ID' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const existing = await prisma.healthMeasurement.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Record not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.healthMeasurement.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: 'Measurement deleted successfully' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Delete measurement error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to delete record' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const PATCH = PUT;
