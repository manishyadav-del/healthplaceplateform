import prisma from '@/lib/db';
import {
  calculateSleepDurationMinutes,
  computeNonOverlappingSleepMinutes,
  calculateSleepGoalProgress,
  computeAverageSleepQuality,
  formatMinutesAsHours,
  formatDateKeyInTimezone,
} from '@/lib/sleepCalc';
import { roundNutrient } from '@/lib/nutritionCalc';

const DEFAULT_SLEEP_GOAL = {
  targetMinutes: 480,
  effectiveFrom: null,
  notes: null,
};

/**
 * Normalize sleep input fields (supporting both bedtime/wakeTime and sleepStart/sleepEnd)
 * and compute durationMinutes on the server.
 */
export function normalizeSleepPayload(input, existing = null) {
  const startRaw = input.sleepStart ?? input.bedtime ?? existing?.bedtime;
  const endRaw = input.sleepEnd ?? input.wakeTime ?? existing?.wakeTime;

  const durationMinutes = calculateSleepDurationMinutes(startRaw, endRaw);
  const bedtime = new Date(startRaw);
  const wakeTime = new Date(endRaw);

  const quality = input.sleepQuality ?? input.quality ?? existing?.quality ?? 'GOOD';
  const nightAwakenings = Number(
    input.awakenings ?? input.nightAwakenings ?? existing?.nightAwakenings ?? 0
  );

  let isNap = existing?.isNap ?? false;
  if (input.recordType !== undefined) {
    isNap = input.recordType === 'NAP';
  } else if (input.isNap !== undefined) {
    isNap = Boolean(input.isNap);
  }

  const date = input.date ? new Date(input.date) : existing?.date && !input.sleepEnd && !input.wakeTime ? new Date(existing.date) : new Date(wakeTime);
  const notes = input.notes !== undefined ? input.notes || null : existing?.notes ?? null;

  return {
    bedtime,
    wakeTime,
    durationMinutes,
    quality,
    nightAwakenings,
    isNap,
    date,
    notes,
  };
}

/**
 * Ensure no overlapping or duplicate sleep sessions exist for the same user.
 */
export async function checkSleepOverlap(userId, start, end, excludeId = null) {
  const where = {
    userId,
    bedtime: { lt: end },
    wakeTime: { gt: start },
  };
  if (excludeId) {
    where.id = { not: excludeId };
  }
  return prisma.sleepRecord.findFirst({ where });
}

/**
 * Format a SleepRecord with convenient Phase 5 aliases while preserving all existing fields.
 */
export function formatSleepRecord(r) {
  return {
    ...r,
    sleepStart: r.bedtime,
    sleepEnd: r.wakeTime,
    sleepQuality: r.quality,
    awakenings: r.nightAwakenings,
    recordType: r.isNap ? 'NAP' : 'NIGHT_SLEEP',
  };
}

/**
 * Retrieve paginated sleep history + daily, weekly & monthly analytics in the user's timezone.
 */
export async function getSleepData(userId, query) {
  const {
    startDate,
    endDate,
    from,
    to,
    recordType,
    page = 1,
    limit = 20,
    sortOrder = 'desc',
    range = '7d',
    timezone = 'UTC',
  } = query;

  const daysCount = range === '30d' ? 30 : 7;
  const todayKey = formatDateKeyInTimezone(new Date(), timezone);
  const [y, m, d] = todayKey.split('-').map(Number);
  const baseUtc = Date.UTC(y, m - 1, d, 12, 0, 0);

  const dayKeys = [];
  const dayMap = {};
  for (let i = daysCount - 1; i >= 0; i--) {
    const dt = new Date(baseUtc - i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().split('T')[0];
    dayKeys.push(key);
    dayMap[key] = {
      date: key,
      displayDate: dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      sessions: [],
      nightSleepMinutes: 0,
      napMinutes: 0,
      totalMinutes: 0,
      totalHours: null, // null distinguishes missing data from 0
      hasData: false,
      goalMet: false,
    };
  }

  const windowStart = new Date(baseUtc - daysCount * 24 * 60 * 60 * 1000);
  const windowEnd = new Date(baseUtc + 2 * 24 * 60 * 60 * 1000);

  // Build paginated list filter
  const effectiveStart = startDate || from;
  const effectiveEnd = endDate || to;
  const listWhere = { userId };

  if (recordType === 'NAP') {
    listWhere.isNap = true;
  } else if (recordType === 'NIGHT_SLEEP') {
    listWhere.isNap = false;
  }

  if (effectiveStart || effectiveEnd) {
    listWhere.date = {};
    if (effectiveStart) listWhere.date.gte = new Date(effectiveStart);
    if (effectiveEnd) {
      const end = new Date(effectiveEnd);
      if (typeof effectiveEnd === 'string' && effectiveEnd.length === 10) {
        end.setHours(23, 59, 59, 999);
      }
      listWhere.date.lte = end;
    }
  }

  const skip = (page - 1) * limit;

  const [goalRecord, windowRecords, filteredRecords, totalFiltered] = await Promise.all([
    prisma.sleepGoal.findUnique({ where: { userId } }),
    prisma.sleepRecord.findMany({
      where: { userId, date: { gte: windowStart, lte: windowEnd } },
      orderBy: { date: 'desc' },
    }),
    prisma.sleepRecord.findMany({
      where: listWhere,
      orderBy: { bedtime: sortOrder },
      skip,
      take: limit,
    }),
    prisma.sleepRecord.count({ where: listWhere }),
  ]);

  const goal = goalRecord || DEFAULT_SLEEP_GOAL;

  // Group window records into dayMap using timezone-aware date key
  for (const r of windowRecords) {
    const key = formatDateKeyInTimezone(r.wakeTime || r.date, timezone);
    if (dayMap[key]) {
      dayMap[key].sessions.push(r);
      dayMap[key].hasData = true;
      if (r.isNap) {
        dayMap[key].napMinutes += r.durationMinutes;
      } else {
        dayMap[key].nightSleepMinutes += r.durationMinutes;
      }
    }
  }

  const dailyTrends = dayKeys.map((k) => {
    const item = dayMap[k];
    if (item.hasData) {
      // Avoid double counting overlapping sessions
      item.totalMinutes = computeNonOverlappingSleepMinutes(item.sessions);
      item.totalHours = formatMinutesAsHours(item.totalMinutes);
      item.goalMet = goal.targetMinutes > 0 && item.totalMinutes >= goal.targetMinutes;
    }
    return {
      date: item.date,
      displayDate: item.displayDate,
      nightSleepMinutes: item.nightSleepMinutes,
      napMinutes: item.napMinutes,
      totalMinutes: item.totalMinutes,
      totalHours: item.totalHours,
      hasData: item.hasData,
      goalMet: item.goalMet,
    };
  });

  // Aggregate metrics across recorded sessions in window
  const recordedDays = dailyTrends.filter((dItem) => dItem.hasData);
  const totalNonOverlappingMinutes = recordedDays.reduce((s, dItem) => s + dItem.totalMinutes, 0);
  const averageMinutes =
    recordedDays.length > 0 ? Math.round(totalNonOverlappingMinutes / recordedDays.length) : 0;
  const averageHours = recordedDays.length > 0 ? (averageMinutes / 60).toFixed(1) : '0.0';

  const durations = recordedDays.map((dItem) => dItem.totalMinutes);
  const bestMinutes = durations.length > 0 ? Math.max(...durations) : null;
  const shortestMinutes = durations.length > 0 ? Math.min(...durations) : null;

  const qualityCounts = {
    EXCELLENT: 0,
    GOOD: 0,
    FAIR: 0,
    AVERAGE: 0,
    POOR: 0,
    VERY_POOR: 0,
  };
  for (const r of windowRecords) {
    if (qualityCounts[r.quality] !== undefined) {
      qualityCounts[r.quality]++;
    }
  }

  const qualitySummary = computeAverageSleepQuality(windowRecords);
  const daysGoalMet = recordedDays.filter((dItem) => dItem.goalMet).length;

  // Today's daily analytics
  const todayTrend = dayMap[todayKey];
  const todayTotalMinutes = todayTrend?.hasData
    ? computeNonOverlappingSleepMinutes(todayTrend.sessions)
    : 0;

  return {
    records: filteredRecords.map(formatSleepRecord),
    pagination: {
      page,
      limit,
      total: totalFiltered,
      totalPages: Math.ceil(totalFiltered / limit),
    },
    goal,
    averageMinutes,
    averageHours,
    totalLogs: windowRecords.length,
    qualityCounts,
    dailyTrends,
    dailyAnalytics: {
      date: todayKey,
      totalMinutes: todayTotalMinutes,
      nightSleepMinutes: todayTrend?.nightSleepMinutes || 0,
      napMinutes: todayTrend?.napMinutes || 0,
      awakenings: (todayTrend?.sessions || []).reduce((s, x) => s + x.nightAwakenings, 0),
      goalProgress: calculateSleepGoalProgress(todayTotalMinutes, goal.targetMinutes),
    },
    summaryAnalytics: {
      range,
      recordedDaysCount: recordedDays.length,
      daysGoalMet,
      bestMinutes,
      shortestMinutes,
      averageQualityScore: qualitySummary.averageScore,
      averageQualityLabel: qualitySummary.averageLabel,
      goalProgressAverage: calculateSleepGoalProgress(averageMinutes, goal.targetMinutes),
    },
  };
}
