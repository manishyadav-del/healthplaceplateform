import prisma from '@/lib/db';
import { MEASUREMENT_TYPES_LIST } from '@/lib/validations';

/**
 * Normalize blood pressure secondaryValue/systolic/diastolic fields symmetrically
 * so clients reading either `secondaryValue` or `diastolic` always get consistent data.
 */
export function normalizeMeasurementPayload(data, existing = null) {
  const effectiveType = data.type || existing?.type;
  const normalized = { ...data };

  if (normalized.value !== undefined) normalized.value = Number(normalized.value);
  if (normalized.recordedAt) normalized.recordedAt = new Date(normalized.recordedAt);

  if (effectiveType === 'BLOOD_PRESSURE') {
    const sys = normalized.systolic ?? normalized.value ?? existing?.systolic ?? existing?.value;
    const dia =
      normalized.secondaryValue ??
      normalized.diastolic ??
      existing?.secondaryValue ??
      existing?.diastolic;

    if (sys !== undefined && sys !== null) {
      normalized.value = Number(sys);
      normalized.systolic = Number(sys);
    }
    if (dia !== undefined && dia !== null) {
      normalized.secondaryValue = Number(dia);
      normalized.diastolic = Number(dia);
    }
  } else if (normalized.secondaryValue !== undefined) {
    normalized.secondaryValue =
      normalized.secondaryValue !== null ? Number(normalized.secondaryValue) : null;
  }

  return normalized;
}

/**
 * Retrieve paginated/filtered measurements for a specific authenticated user.
 */
export async function listUserMeasurements(userId, query) {
  const { type, from, to, page = 1, limit = 20, sortOrder = 'desc', latest, search } = query;

  const where = { userId };

  if (type) {
    where.type = type;
  }

  if (from || to) {
    where.recordedAt = {};
    if (from) {
      where.recordedAt.gte = new Date(from);
    }
    if (to) {
      const end = new Date(to);
      // If a bare date (YYYY-MM-DD) is supplied, include the whole day
      if (typeof to === 'string' && to.length === 10) {
        end.setHours(23, 59, 59, 999);
      }
      where.recordedAt.lte = end;
    }
  }

  if (search && search.trim()) {
    const term = search.trim();
    where.OR = [
      { notes: { contains: term, mode: 'insensitive' } },
      { context: { contains: term, mode: 'insensitive' } },
      { unit: { contains: term, mode: 'insensitive' } },
    ];
  }

  if (latest === 'true') {
    const latestRecord = await prisma.healthMeasurement.findFirst({
      where,
      orderBy: { recordedAt: 'desc' },
    });
    return {
      measurements: latestRecord ? [latestRecord] : [],
      pagination: {
        page: 1,
        limit: 1,
        total: latestRecord ? 1 : 0,
        totalPages: latestRecord ? 1 : 0,
      },
    };
  }

  const skip = (page - 1) * limit;

  const [measurements, total] = await Promise.all([
    prisma.healthMeasurement.findMany({
      where,
      orderBy: { recordedAt: sortOrder },
      skip,
      take: limit,
    }),
    prisma.healthMeasurement.count({ where }),
  ]);

  return {
    measurements,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Compute latest + previous values and measurement counts across all supported types
 * for a single user without N+1 queries.
 */
export async function getUserMeasurementSummary(userId) {
  const [countsRaw, recentRecords] = await Promise.all([
    prisma.healthMeasurement.groupBy({
      by: ['type'],
      where: { userId },
      _count: { id: true },
    }),
    prisma.healthMeasurement.findMany({
      where: { userId },
      orderBy: { recordedAt: 'desc' },
      take: 200,
    }),
  ]);

  const countsByType = {};
  let totalCount = 0;
  for (const row of countsRaw) {
    countsByType[row.type] = row._count.id;
    totalCount += row._count.id;
  }

  const byType = {};
  for (const t of MEASUREMENT_TYPES_LIST) {
    const matching = recentRecords.filter((r) => r.type === t);
    const latest = matching[0] || null;
    const previous = matching[1] || null;

    byType[t] = {
      count: countsByType[t] || 0,
      latest: latest ? formatSummaryItem(latest) : null,
      previous: previous ? formatSummaryItem(previous) : null,
    };
  }

  return {
    totalCount,
    countsByType,
    byType,
  };
}

function formatSummaryItem(record) {
  return {
    id: record.id,
    type: record.type,
    value: record.value,
    secondaryValue: record.secondaryValue ?? record.diastolic ?? null,
    systolic: record.systolic ?? (record.type === 'BLOOD_PRESSURE' ? record.value : null),
    diastolic: record.diastolic ?? record.secondaryValue ?? null,
    unit: record.unit,
    context: record.context,
    recordedAt: record.recordedAt,
    notes: record.notes,
  };
}
