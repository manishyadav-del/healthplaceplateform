import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { measurementSchema, measurementQuerySchema } from '@/lib/validations';
import {
  listUserMeasurements,
  getUserMeasurementSummary,
  normalizeMeasurementPayload,
} from '@/lib/services/measurements';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`measurements:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    const { searchParams } = new URL(request.url);
    const rawParams = {
      type: searchParams.get('type') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
      latest: searchParams.get('latest') || undefined,
      search: searchParams.get('search') || undefined,
    };

    const parsedQuery = measurementQuerySchema.safeParse(rawParams);
    if (!parsedQuery.success) {
      return NextResponse.json(
        { error: parsedQuery.error.errors[0]?.message || 'Invalid query parameters' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const includeSummary = searchParams.get('summary') === 'true';

    const [{ measurements, pagination }, summary] = await Promise.all([
      listUserMeasurements(user.id, parsedQuery.data),
      includeSummary ? getUserMeasurementSummary(user.id) : Promise.resolve(null),
    ]);

    const responseBody = { measurements, pagination };
    if (summary) {
      responseBody.summary = summary;
    }

    return NextResponse.json(responseBody, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Fetch measurements error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve measurements' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`measurements:post:${user.id}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return rateLimitResponse(rl.retryAfterSeconds);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    // Never trust client-supplied userId
    if (body && typeof body === 'object') {
      delete body.userId;
      delete body.id;
    }

    const parsed = measurementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid measurement data' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const normalized = normalizeMeasurementPayload(parsed.data);

    const measurement = await prisma.healthMeasurement.create({
      data: {
        userId: user.id,
        type: normalized.type,
        value: normalized.value,
        secondaryValue: normalized.secondaryValue ?? null,
        unit: normalized.unit,
        systolic: normalized.systolic ?? null,
        diastolic: normalized.diastolic ?? null,
        context: normalized.context || null,
        recordedAt: normalized.recordedAt,
        notes: normalized.notes || null,
      },
    });

    return NextResponse.json({ measurement }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Create measurement error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to record health measurement' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'measurements', route: '/api/journey/measurements' });
export const POST = withMonitoring(handlePOST, { module: 'measurements', route: '/api/journey/measurements' });
