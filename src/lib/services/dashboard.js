import prisma from '@/lib/db';
import { formatDateKeyInTimezone, roundNutrient } from '@/lib/nutritionCalc';
import { computeNonOverlappingSleepMinutes, formatMinutesAsHours } from '@/lib/sleepCalc';

export const ACTIVITY_TYPES = [
  'ALL',
  'MEASUREMENT',
  'NUTRITION',
  'WATER',
  'SLEEP',
  'APPOINTMENT',
  'JOURNAL',
];

/**
 * Fetch unified, paginated recent activity across Measurements, Nutrition,
 * Hydration, Sleep, Appointments, and Journal Entries for the authenticated user.
 */
export async function getDashboardRecentActivity(userId, { type = 'ALL', page = 1, limit = 10 } = {}) {
  const fetchLimit = Math.min(page * limit, 100);
  const want = (t) => type === 'ALL' || type === t;

  const [measurements, nutrition, water, sleep, appointments, journal] = await Promise.all([
    want('MEASUREMENT')
      ? prisma.healthMeasurement.findMany({
          where: { userId },
          orderBy: { recordedAt: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            type: true,
            value: true,
            secondaryValue: true,
            systolic: true,
            diastolic: true,
            unit: true,
            recordedAt: true,
          },
        })
      : Promise.resolve([]),
    want('NUTRITION')
      ? prisma.nutritionEntry.findMany({
          where: { userId },
          orderBy: { date: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            foodName: true,
            mealCategory: true,
            calories: true,
            protein: true,
            date: true,
          },
        })
      : Promise.resolve([]),
    want('WATER')
      ? prisma.waterIntake.findMany({
          where: { userId },
          orderBy: { date: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            amountMl: true,
            beverageType: true,
            date: true,
          },
        })
      : Promise.resolve([]),
    want('SLEEP')
      ? prisma.sleepRecord.findMany({
          where: { userId },
          orderBy: { wakeTime: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            durationMinutes: true,
            quality: true,
            isNap: true,
            wakeTime: true,
          },
        })
      : Promise.resolve([]),
    want('APPOINTMENT')
      ? prisma.appointment.findMany({
          where: { userId },
          orderBy: { appointmentDate: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            doctorName: true,
            clinicOrHospital: true,
            appointmentDate: true,
            followUpStatus: true,
          },
        })
      : Promise.resolve([]),
    want('JOURNAL')
      ? prisma.journalEntry.findMany({
          where: { userId },
          orderBy: { entryDate: 'desc' },
          take: fetchLimit,
          select: {
            id: true,
            title: true,
            mood: true,
            entryDate: true,
          },
        })
      : Promise.resolve([]),
  ]);

  const events = [];

  for (const m of measurements) {
    const valStr =
      m.type === 'BLOOD_PRESSURE'
        ? `${m.systolic ?? m.value}/${m.secondaryValue ?? m.diastolic ?? '—'} ${m.unit}`
        : `${m.value} ${m.unit}`;
    events.push({
      id: `MEASUREMENT:${m.id}`,
      recordId: m.id,
      type: 'MEASUREMENT',
      categoryLabel: 'Measurement',
      title: m.type.replace(/_/g, ' '),
      valueSummary: valStr,
      timestamp: m.recordedAt,
      href: '/dashboard/measurements',
    });
  }

  for (const n of nutrition) {
    events.push({
      id: `NUTRITION:${n.id}`,
      recordId: n.id,
      type: 'NUTRITION',
      categoryLabel: 'Nutrition',
      title: n.foodName,
      valueSummary: `${n.calories} kcal • ${n.protein}g protein (${n.mealCategory.toLowerCase().replace('_', ' ')})`,
      timestamp: n.date,
      href: '/dashboard/nutrition',
    });
  }

  for (const w of water) {
    events.push({
      id: `WATER:${w.id}`,
      recordId: w.id,
      type: 'WATER',
      categoryLabel: 'Hydration',
      title: (w.beverageType || 'WATER') === 'WATER' ? 'Plain Water' : w.beverageType.replace(/_/g, ' '),
      valueSummary: `+${w.amountMl} ml`,
      timestamp: w.date,
      href: '/dashboard/water',
    });
  }

  for (const s of sleep) {
    events.push({
      id: `SLEEP:${s.id}`,
      recordId: s.id,
      type: 'SLEEP',
      categoryLabel: 'Sleep',
      title: s.isNap ? 'Daytime Nap' : 'Night Sleep',
      valueSummary: `${(s.durationMinutes / 60).toFixed(1)} hrs (${s.quality.toLowerCase().replace('_', ' ')})`,
      timestamp: s.wakeTime,
      href: '/dashboard/sleep',
    });
  }

  for (const a of appointments) {
    events.push({
      id: `APPOINTMENT:${a.id}`,
      recordId: a.id,
      type: 'APPOINTMENT',
      categoryLabel: 'Appointment',
      title: a.doctorName,
      valueSummary: `${a.clinicOrHospital} (${a.followUpStatus})`,
      timestamp: a.appointmentDate,
      href: '/dashboard/appointments',
    });
  }

  for (const j of journal) {
    events.push({
      id: `JOURNAL:${j.id}`,
      recordId: j.id,
      type: 'JOURNAL',
      categoryLabel: 'Journal',
      title: j.title,
      valueSummary: `Mood: ${j.mood.toLowerCase()}`,
      timestamp: j.entryDate,
      href: '/dashboard/journal',
    });
  }

  events.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const total = events.length;
  const skip = (page - 1) * limit;
  const items = events.slice(skip, skip + limit);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Aggregate daily time-series analytics across Measurements, Nutrition, Hydration,
 * Sleep, Symptoms, and Medication Adherence using the user's configured timezone.
 */
export async function getDashboardAnalyticsData(
  userId,
  { range = '7d', from = null, to = null, timezone = 'UTC' } = {}
) {
  let startDate;
  let endDate = new Date();
  endDate.setHours(23, 59, 59, 999);

  if (from && to) {
    startDate = typeof from === 'string' && from.length === 10
      ? new Date(`${from}T00:00:00.000Z`)
      : new Date(from);
    endDate = typeof to === 'string' && to.length === 10
      ? new Date(`${to}T23:59:59.999Z`)
      : new Date(to);
  } else {
    let days = 7;
    if (range === '30d') days = 30;
    if (range === '90d') days = 90;
    startDate = new Date();
    startDate.setDate(startDate.getDate() - (days - 1));
    startDate.setHours(0, 0, 0, 0);
  }

  // Widen DB query by 1 day on each side so timezone offsets never clip boundary events
  const queryStart = new Date(startDate.getTime() - 24 * 60 * 60 * 1000);
  const queryEnd = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);

  const [
    weights,
    bloodPressures,
    symptoms,
    nutritionEntries,
    waterEntries,
    sleepRecords,
    medLogs,
    nutritionGoal,
    hydrationGoal,
    sleepGoal,
  ] = await Promise.all([
    prisma.healthMeasurement.findMany({
      where: { userId, type: 'WEIGHT', recordedAt: { gte: queryStart, lte: queryEnd } },
      orderBy: { recordedAt: 'asc' },
      select: { value: true, recordedAt: true },
    }),
    prisma.healthMeasurement.findMany({
      where: { userId, type: 'BLOOD_PRESSURE', recordedAt: { gte: queryStart, lte: queryEnd } },
      orderBy: { recordedAt: 'asc' },
      select: { value: true, systolic: true, diastolic: true, secondaryValue: true, recordedAt: true },
    }),
    prisma.symptom.findMany({
      where: { userId, onsetDate: { gte: queryStart, lte: queryEnd } },
      orderBy: { onsetDate: 'asc' },
      select: { severity: true, severityScore: true, onsetDate: true },
    }),
    prisma.nutritionEntry.findMany({
      where: { userId, date: { gte: queryStart, lte: queryEnd } },
      orderBy: { date: 'asc' },
      select: { calories: true, protein: true, carbohydrates: true, fat: true, fiber: true, date: true },
    }),
    prisma.waterIntake.findMany({
      where: { userId, date: { gte: queryStart, lte: queryEnd } },
      orderBy: { date: 'asc' },
      select: { amountMl: true, beverageType: true, date: true },
    }),
    prisma.sleepRecord.findMany({
      where: { userId, date: { gte: queryStart, lte: queryEnd } },
      orderBy: { bedtime: 'asc' },
      select: { bedtime: true, wakeTime: true, durationMinutes: true, date: true },
    }),
    prisma.medicationLog.findMany({
      where: { userId, scheduledDate: { gte: queryStart, lte: queryEnd } },
      select: { status: true, scheduledDate: true },
    }),
    prisma.nutritionGoal.findUnique({ where: { userId } }),
    prisma.hydrationGoal.findUnique({ where: { userId } }),
    prisma.sleepGoal.findUnique({ where: { userId } }),
  ]);

  const startKey = formatDateKeyInTimezone(startDate, timezone);
  const endKey = formatDateKeyInTimezone(endDate, timezone);

  const [sy, sm, sd] = startKey.split('-').map(Number);
  const [ey, em, ed] = endKey.split('-').map(Number);
  let currUtc = Date.UTC(sy, sm - 1, sd, 12, 0, 0);
  const endUtc = Date.UTC(ey, em - 1, ed, 12, 0, 0);

  const dayKeys = [];
  const daysMap = {};
  while (currUtc <= endUtc && dayKeys.length < 366) {
    const dt = new Date(currUtc);
    const key = dt.toISOString().split('T')[0];
    dayKeys.push(key);
    daysMap[key] = {
      date: key,
      displayDate: dt.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      weight: null,
      systolic: null,
      diastolic: null,
      calories: 0,
      protein: 0,
      waterMl: 0,
      otherBeverageMl: 0,
      sleepHours: null,
      sleepSessions: [],
      symptomCount: 0,
      maxSeverityScore: null,
      dosesScheduled: 0,
      dosesTaken: 0,
      goalCompletion: {
        waterMet: false,
        sleepMet: false,
        calorieTargetMet: false,
      },
    };
    currUtc += 24 * 60 * 60 * 1000;
  }

  for (const w of weights) {
    const key = formatDateKeyInTimezone(w.recordedAt, timezone);
    if (daysMap[key]) daysMap[key].weight = w.value;
  }

  for (const bp of bloodPressures) {
    const key = formatDateKeyInTimezone(bp.recordedAt, timezone);
    if (daysMap[key]) {
      daysMap[key].systolic = bp.systolic ?? bp.value;
      daysMap[key].diastolic = bp.secondaryValue ?? bp.diastolic ?? null;
    }
  }

  for (const s of symptoms) {
    const key = formatDateKeyInTimezone(s.onsetDate, timezone);
    if (daysMap[key]) {
      daysMap[key].symptomCount++;
      const score =
        s.severityScore ||
        (s.severity === 'CRITICAL' ? 10 : s.severity === 'SEVERE' ? 8 : s.severity === 'MODERATE' ? 5 : 2);
      if (daysMap[key].maxSeverityScore === null || score > daysMap[key].maxSeverityScore) {
        daysMap[key].maxSeverityScore = score;
      }
    }
  }

  for (const n of nutritionEntries) {
    const key = formatDateKeyInTimezone(n.date, timezone);
    if (daysMap[key]) {
      daysMap[key].calories = roundNutrient(daysMap[key].calories + n.calories, 1);
      daysMap[key].protein = roundNutrient(daysMap[key].protein + n.protein, 1);
    }
  }

  for (const w of waterEntries) {
    const key = formatDateKeyInTimezone(w.date, timezone);
    if (daysMap[key]) {
      if ((w.beverageType || 'WATER') === 'WATER') {
        daysMap[key].waterMl += w.amountMl;
      } else {
        daysMap[key].otherBeverageMl += w.amountMl;
      }
    }
  }

  for (const sl of sleepRecords) {
    const key = formatDateKeyInTimezone(sl.wakeTime || sl.date, timezone);
    if (daysMap[key]) {
      daysMap[key].sleepSessions.push(sl);
    }
  }

  for (const l of medLogs) {
    const key = formatDateKeyInTimezone(l.scheduledDate, timezone);
    if (daysMap[key]) {
      daysMap[key].dosesScheduled++;
      if (l.status === 'TAKEN') daysMap[key].dosesTaken++;
    }
  }

  const waterTarget = hydrationGoal?.isDisabled ? null : hydrationGoal?.dailyTargetMl ?? 2000;
  const sleepTargetMins = sleepGoal?.targetMinutes ?? 480;
  const calTarget = nutritionGoal?.calorieTarget ?? 2000;

  const timeSeries = dayKeys.map((k) => {
    const d = daysMap[k];
    if (d.sleepSessions.length > 0) {
      const mins = computeNonOverlappingSleepMinutes(d.sleepSessions);
      d.sleepHours = formatMinutesAsHours(mins);
      d.goalCompletion.sleepMet = sleepTargetMins > 0 && mins >= sleepTargetMins;
    }
    d.goalCompletion.waterMet = waterTarget !== null && waterTarget > 0 && d.waterMl >= waterTarget;
    d.goalCompletion.calorieTargetMet = calTarget > 0 && d.calories > 0 && d.calories <= calTarget;
    delete d.sleepSessions;
    return d;
  });

  const recordedWeights = timeSeries.filter((d) => d.weight !== null);
  const recordedSleeps = timeSeries.filter((d) => d.sleepHours !== null);
  const avgSleep =
    recordedSleeps.length > 0
      ? roundNutrient(recordedSleeps.reduce((sum, d) => sum + d.sleepHours, 0) / recordedSleeps.length, 1).toFixed(1)
      : null;

  const totalDoses = medLogs.length;
  const takenDoses = medLogs.filter((l) => l.status === 'TAKEN').length;
  const overallAdherence = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 100;

  return {
    range,
    timezone,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    timeSeries,
    stats: {
      weightPoints: recordedWeights.length,
      latestWeight: recordedWeights.length > 0 ? recordedWeights[recordedWeights.length - 1].weight : null,
      avgSleep,
      overallAdherence,
      totalSymptoms: symptoms.length,
      totalWaterLogs: waterEntries.length,
      totalMealsLogged: nutritionEntries.length,
      waterGoalsMetDays: timeSeries.filter((d) => d.goalCompletion.waterMet).length,
      sleepGoalsMetDays: timeSeries.filter((d) => d.goalCompletion.sleepMet).length,
    },
  };
}
