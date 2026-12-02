import prisma from '@/lib/db';
import {
  summarizeHydrationEntries,
  formatDateKeyInTimezone,
} from '@/lib/hydrationCalc';
import { roundNutrient } from '@/lib/nutritionCalc';

const DEFAULT_HYDRATION_GOAL = {
  dailyTargetMl: 2000,
  isDisabled: false,
  effectiveFrom: null,
  notes: null,
};

/**
 * Retrieve paginated hydration records + daily summary + 7d/30d analytics
 * using the user's configured timezone.
 */
export async function getHydrationData(userId, query) {
  const {
    date,
    startDate,
    endDate,
    from,
    to,
    beverageType,
    page = 1,
    limit = 20,
    sortOrder = 'desc',
    range = '7d',
    timezone = 'UTC',
  } = query;

  const targetDate = date ? new Date(date) : new Date();
  const targetDayKey = formatDateKeyInTimezone(targetDate, timezone);
  const daysCount = range === '30d' ? 30 : 7;

  // Build UTC-centered day keys for the history window
  const [y, m, d] = targetDayKey.split('-').map(Number);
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
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      plainWaterMl: 0,
      otherBeverageMl: 0,
      totalMl: 0,
      recordsCount: 0,
      goalMet: false,
    };
  }

  // Widen DB window by 1 day on each side so timezone offsets never clip entries
  const windowStart = new Date(baseUtc - daysCount * 24 * 60 * 60 * 1000);
  const windowEnd = new Date(baseUtc + 2 * 24 * 60 * 60 * 1000);

  // Build history/table filter
  const effectiveStart = startDate || from;
  const effectiveEnd = endDate || to;
  const listWhere = { userId };

  if (beverageType && beverageType !== 'ALL') {
    listWhere.beverageType = beverageType;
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

  const [goalRecord, windowEntries, filteredEntries, totalFiltered] = await Promise.all([
    prisma.hydrationGoal.findUnique({ where: { userId } }),
    prisma.waterIntake.findMany({
      where: { userId, date: { gte: windowStart, lte: windowEnd } },
      orderBy: { date: 'desc' },
    }),
    prisma.waterIntake.findMany({
      where: listWhere,
      orderBy: { date: sortOrder },
      skip,
      take: limit,
    }),
    prisma.waterIntake.count({ where: listWhere }),
  ]);

  const goal = goalRecord || DEFAULT_HYDRATION_GOAL;

  // Group window entries into dayMap & extract targetDate entries
  const todayEntries = [];
  for (const entry of windowEntries) {
    const key = formatDateKeyInTimezone(entry.date, timezone);
    if (key === targetDayKey) {
      todayEntries.push(entry);
    }
    if (dayMap[key]) {
      if ((entry.beverageType || 'WATER') === 'WATER') {
        dayMap[key].plainWaterMl += entry.amountMl;
      } else {
        dayMap[key].otherBeverageMl += entry.amountMl;
      }
      dayMap[key].totalMl += entry.amountMl;
      dayMap[key].recordsCount += 1;
    }
  }

  const history = dayKeys.map((k) => {
    const item = dayMap[k];
    item.goalMet = !goal.isDisabled && goal.dailyTargetMl > 0 && item.plainWaterMl >= goal.dailyTargetMl;
    return item;
  });

  const dailySummary = summarizeHydrationEntries(todayEntries, goal);
  const totalPlainWaterWindow = history.reduce((sum, h) => sum + h.plainWaterMl, 0);
  const totalOtherWindow = history.reduce((sum, h) => sum + h.otherBeverageMl, 0);
  const daysGoalMet = history.filter((h) => h.goalMet).length;

  return {
    date: targetDayKey,
    // Backward-compatible fields + separated plainWaterMl / otherBeverageMl
    todayTotal: dailySummary.plainWaterMl,
    todayPlainWaterMl: dailySummary.plainWaterMl,
    todayOtherBeverageMl: dailySummary.otherBeverageMl,
    todayEntries,
    dailySummary,
    goal,
    entries: filteredEntries,
    pagination: {
      page,
      limit,
      total: totalFiltered,
      totalPages: Math.ceil(totalFiltered / limit),
    },
    history,
    analytics: {
      range,
      daysCount,
      averageDailyPlainWaterMl: roundNutrient(totalPlainWaterWindow / daysCount, 1),
      averageDailyOtherBeverageMl: roundNutrient(totalOtherWindow / daysCount, 1),
      daysGoalMet,
    },
  };
}
