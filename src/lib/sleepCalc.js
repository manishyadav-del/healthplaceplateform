import { formatDateKeyInTimezone, roundNutrient } from './nutritionCalc.js';

export const SLEEP_QUALITIES = [
  { value: 'EXCELLENT', label: 'Excellent', score: 5 },
  { value: 'GOOD', label: 'Good', score: 4 },
  { value: 'FAIR', label: 'Fair', score: 3 },
  { value: 'AVERAGE', label: 'Average', score: 3 },
  { value: 'POOR', label: 'Poor', score: 2 },
  { value: 'VERY_POOR', label: 'Very Poor', score: 1 },
];

export const SLEEP_QUALITY_VALUES = SLEEP_QUALITIES.map((q) => q.value);

export const SLEEP_RECORD_TYPES = ['NIGHT_SLEEP', 'NAP'];

export const QUALITY_SCORE_MAP = {
  VERY_POOR: 1,
  POOR: 2,
  FAIR: 3,
  AVERAGE: 3,
  GOOD: 4,
  EXCELLENT: 5,
};

/**
 * Calculate sleep duration in minutes from explicit start and end timestamps.
 * Rejects missing, malformed, or negative/zero-duration sessions (end <= start).
 */
export function calculateSleepDurationMinutes(sleepStart, sleepEnd) {
  if (!sleepStart || !sleepEnd) {
    throw new Error('Both sleep start and wake-up timestamps are required');
  }
  const start = new Date(sleepStart);
  const end = new Date(sleepEnd);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Invalid sleep start or wake-up timestamp');
  }

  const diffMs = end.getTime() - start.getTime();
  if (diffMs <= 0) {
    throw new Error('Wake-up time must be after sleep start time');
  }

  const durationMinutes = Math.round(diffMs / (1000 * 60));
  if (durationMinutes < 1) {
    throw new Error('Sleep duration must be at least 1 minute');
  }
  if (durationMinutes > 4320) {
    throw new Error('Single sleep session cannot exceed 72 hours');
  }

  return durationMinutes;
}

/**
 * Merge overlapping [bedtime, wakeTime] intervals so overlapping sleep records
 * are never double-counted in aggregated daily/weekly/monthly totals.
 */
export function computeNonOverlappingSleepMinutes(sessions = []) {
  const intervals = sessions
    .map((s) => {
      const start = new Date(s.bedtime || s.sleepStart).getTime();
      const end = new Date(s.wakeTime || s.sleepEnd).getTime();
      return { start, end };
    })
    .filter((iv) => Number.isFinite(iv.start) && Number.isFinite(iv.end) && iv.end > iv.start)
    .sort((a, b) => a.start - b.start);

  if (intervals.length === 0) return 0;

  const merged = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = intervals[i];
    if (curr.start <= prev.end) {
      prev.end = Math.max(prev.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }

  return merged.reduce((sum, iv) => sum + Math.round((iv.end - iv.start) / (1000 * 60)), 0);
}

/**
 * Compute sleep goal completion percentage safely.
 */
export function calculateSleepGoalProgress(durationMinutes, targetMinutes) {
  const target = Number(targetMinutes);
  if (!Number.isFinite(target) || target <= 0) return null;
  const actual = Math.max(0, Number(durationMinutes) || 0);
  return roundNutrient((actual / target) * 100, 1);
}

/**
 * Compute numeric average quality score (1-5) and corresponding label.
 */
export function computeAverageSleepQuality(records = []) {
  const scored = records
    .map((r) => QUALITY_SCORE_MAP[r.quality])
    .filter((score) => typeof score === 'number');

  if (scored.length === 0) {
    return { averageScore: null, averageLabel: null };
  }

  const avg = roundNutrient(scored.reduce((a, b) => a + b, 0) / scored.length, 2);
  let averageLabel = 'FAIR';
  if (avg >= 4.5) averageLabel = 'EXCELLENT';
  else if (avg >= 3.5) averageLabel = 'GOOD';
  else if (avg >= 2.5) averageLabel = 'FAIR';
  else if (avg >= 1.5) averageLabel = 'POOR';
  else averageLabel = 'VERY_POOR';

  return { averageScore: avg, averageLabel };
}

export function formatMinutesAsHours(minutes) {
  if (minutes === null || minutes === undefined) return null;
  return roundNutrient(Number(minutes) / 60, 1);
}

export { formatDateKeyInTimezone };
