import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '7d';
    const fromStr = searchParams.get('from');
    const toStr = searchParams.get('to');

    let startDate;
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (fromStr && toStr) {
      startDate = new Date(fromStr);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(toStr);
      endDate.setHours(23, 59, 59, 999);
    } else {
      let days = 7;
      if (range === '30d') days = 30;
      if (range === '90d') days = 90;
      startDate = new Date();
      startDate.setDate(startDate.getDate() - (days - 1));
      startDate.setHours(0, 0, 0, 0);
    }

    // 1. Fetch Weight Records
    const weights = await prisma.healthMeasurement.findMany({
      where: {
        userId: user.id,
        type: 'WEIGHT',
        recordedAt: { gte: startDate, lte: endDate },
      },
      orderBy: { recordedAt: 'asc' },
    });

    // 2. Fetch Blood Pressure Records
    const bloodPressures = await prisma.healthMeasurement.findMany({
      where: {
        userId: user.id,
        type: 'BLOOD_PRESSURE',
        recordedAt: { gte: startDate, lte: endDate },
      },
      orderBy: { recordedAt: 'asc' },
    });

    // 3. Fetch Symptoms
    const symptoms = await prisma.symptom.findMany({
      where: {
        userId: user.id,
        onsetDate: { gte: startDate, lte: endDate },
      },
      orderBy: { onsetDate: 'asc' },
    });

    // 4. Fetch Nutrition
    const nutritionEntries = await prisma.nutritionEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    // 5. Fetch Water
    const waterEntries = await prisma.waterIntake.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    // 6. Fetch Sleep
    const sleepRecords = await prisma.sleepRecord.findMany({
      where: {
        userId: user.id,
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: 'asc' },
    });

    // 7. Fetch Medication Logs
    const medLogs = await prisma.medicationLog.findMany({
      where: {
        userId: user.id,
        scheduledDate: { gte: startDate, lte: endDate },
      },
      orderBy: { scheduledDate: 'asc' },
      include: { medicine: true },
    });

    // Construct daily timeline buckets between startDate and endDate
    const daysMap = {};
    const curr = new Date(startDate);
    while (curr <= endDate) {
      const key = curr.toISOString().split('T')[0];
      daysMap[key] = {
        date: key,
        displayDate: curr.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        }),
        weight: null, // explicitly null if missing
        systolic: null,
        diastolic: null,
        calories: 0,
        protein: 0,
        waterMl: 0,
        sleepHours: null,
        symptomCount: 0,
        maxSeverityScore: null,
        dosesScheduled: 0,
        dosesTaken: 0,
      };
      curr.setDate(curr.getDate() + 1);
    }

    // Populate weights
    weights.forEach((w) => {
      const key = new Date(w.recordedAt).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].weight = w.value;
      }
    });

    // Populate blood pressures
    bloodPressures.forEach((bp) => {
      const key = new Date(bp.recordedAt).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].systolic = bp.systolic || bp.value;
        daysMap[key].diastolic = bp.diastolic || null;
      }
    });

    // Populate symptoms
    symptoms.forEach((s) => {
      const key = new Date(s.onsetDate).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].symptomCount++;
        const score = s.severityScore || (s.severity === 'CRITICAL' ? 10 : s.severity === 'SEVERE' ? 8 : s.severity === 'MODERATE' ? 5 : 2);
        if (daysMap[key].maxSeverityScore === null || score > daysMap[key].maxSeverityScore) {
          daysMap[key].maxSeverityScore = score;
        }
      }
    });

    // Populate nutrition
    nutritionEntries.forEach((n) => {
      const key = new Date(n.date).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].calories += n.calories;
        daysMap[key].protein = Math.round((daysMap[key].protein + n.protein) * 10) / 10;
      }
    });

    // Populate water
    waterEntries.forEach((w) => {
      const key = new Date(w.date).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].waterMl += w.amountMl;
      }
    });

    // Populate sleep
    sleepRecords.forEach((sl) => {
      const key = new Date(sl.date).toISOString().split('T')[0];
      if (daysMap[key]) {
        const hrs = parseFloat((sl.durationMinutes / 60).toFixed(1));
        daysMap[key].sleepHours = daysMap[key].sleepHours !== null ? daysMap[key].sleepHours + hrs : hrs;
      }
    });

    // Populate medication adherence
    medLogs.forEach((l) => {
      const key = new Date(l.scheduledDate).toISOString().split('T')[0];
      if (daysMap[key]) {
        daysMap[key].dosesScheduled++;
        if (l.status === 'TAKEN') {
          daysMap[key].dosesTaken++;
        }
      }
    });

    const timeSeries = Object.values(daysMap);

    // Compute summary stats
    const recordedWeights = timeSeries.filter((d) => d.weight !== null);
    const recordedSleeps = timeSeries.filter((d) => d.sleepHours !== null);
    const avgSleep =
      recordedSleeps.length > 0
        ? (recordedSleeps.reduce((sum, d) => sum + d.sleepHours, 0) / recordedSleeps.length).toFixed(1)
        : null;

    const totalDoses = medLogs.length;
    const takenDoses = medLogs.filter((l) => l.status === 'TAKEN').length;
    const overallAdherence = totalDoses > 0 ? Math.round((takenDoses / totalDoses) * 100) : 100;

    return NextResponse.json(
      {
        range,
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
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Analytics fetch error:', error);
    return NextResponse.json({ error: 'Failed to generate health analytics' }, { status: 500 });
  }
}
