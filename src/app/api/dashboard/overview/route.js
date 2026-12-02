import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { getUserMeasurementSummary } from '@/lib/services/measurements';
import { calculateGoalProgress, roundNutrient } from '@/lib/nutritionCalc';
import { summarizeHydrationEntries, formatDateKeyInTimezone } from '@/lib/hydrationCalc';
import { calculateSleepGoalProgress } from '@/lib/sleepCalc';
import { getDashboardRecentActivity } from '@/lib/services/dashboard';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`dashboard:overview:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const timeZone = searchParams.get('timezone') || 'UTC';
    const todayKey = formatDateKeyInTimezone(new Date(), timeZone);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const waterWindowStart = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const waterWindowEnd = new Date(Date.now() + 24 * 60 * 60 * 1000);

    // 1. User Profile & Health Journey Info
    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });

    const journey = await prisma.healthJourney.findUnique({
      where: { userId: user.id },
    });

    // 2. Comprehensive Health Measurement Summary (latest, previous, counts)
    const measurementSummary = await getUserMeasurementSummary(user.id);
    const latestWeight = measurementSummary.byType.WEIGHT?.latest || null;
    const latestBP = measurementSummary.byType.BLOOD_PRESSURE?.latest || null;
    const latestGlucose = measurementSummary.byType.BLOOD_GLUCOSE?.latest || null;
    const latestHeartRate = measurementSummary.byType.HEART_RATE?.latest || null;

    // 3. Active Symptoms
    const recentSymptoms = await prisma.symptom.findMany({
      where: { userId: user.id },
      orderBy: { onsetDate: 'desc' },
      take: 4,
    });

    // 4. Active Medicines
    const activeMedicines = await prisma.medicine.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { startDate: 'desc' },
      take: 4,
    });

    // 5. Upcoming Appointments
    const upcomingAppointments = await prisma.appointment.findMany({
      where: {
        userId: user.id,
        appointmentDate: { gte: todayStart },
      },
      orderBy: { appointmentDate: 'asc' },
      take: 3,
    });

    // 6. Today's Water Intake & Goal (Plain water vs other beverages, timezone-aware)
    const [waterWindowEntries, hydrationGoal] = await Promise.all([
      prisma.waterIntake.findMany({
        where: {
          userId: user.id,
          date: { gte: waterWindowStart, lte: waterWindowEnd },
        },
        orderBy: { date: 'desc' },
      }),
      prisma.hydrationGoal.findUnique({
        where: { userId: user.id },
      }),
    ]);

    const todayWaterEntries = waterWindowEntries.filter(
      (item) => formatDateKeyInTimezone(item.date, timeZone) === todayKey
    );
    const waterSummary = summarizeHydrationEntries(todayWaterEntries, hydrationGoal);

    // 7. Today's Nutrition Intake & Goal
    const todayNutritionEntries = await prisma.nutritionEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: todayStart, lte: todayEnd },
      },
      orderBy: { date: 'desc' },
    });

    const todayCalories = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.calories, 0), 1);
    const todayProtein = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.protein, 0), 1);
    const todayCarbs = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.carbohydrates, 0), 1);
    const todayFat = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.fat, 0), 1);
    const todayFiber = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.fiber, 0), 1);

    const nutritionGoal = await prisma.nutritionGoal.findUnique({
      where: { userId: user.id },
    });
    const goalCalories = nutritionGoal?.calorieTarget ?? 2000;
    const goalProtein = nutritionGoal?.proteinTarget ?? 60;
    const goalCarbs = nutritionGoal?.carbTarget ?? 250;
    const goalFat = nutritionGoal?.fatTarget ?? 60;
    const goalFiber = nutritionGoal?.fiberTarget ?? 30;

    // 8. Recent Sleep Records & Goal
    const [recentSleepRecords, sleepGoal] = await Promise.all([
      prisma.sleepRecord.findMany({
        where: { userId: user.id },
        orderBy: { bedtime: 'desc' },
        take: 7,
      }),
      prisma.sleepGoal.findUnique({
        where: { userId: user.id },
      }),
    ]);
    const latestSleep = recentSleepRecords[0] || null;
    const sleepGoalMinutes = sleepGoal?.targetMinutes ?? 480;
    const avgSleepMinutes =
      recentSleepRecords.length > 0
        ? Math.round(
            recentSleepRecords.reduce((sum, r) => sum + r.durationMinutes, 0) / recentSleepRecords.length
          )
        : 0;

    // 9. Active Wellness Goals
    const activeGoals = await prisma.healthGoal.findMany({
      where: { userId: user.id, isCompleted: false },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

    // 10. Unread Notifications Count
    const unreadNotifications = await prisma.notification.count({
      where: { userId: user.id, isRead: false },
    });

    // 11. Recent Health Documents & Unified Recent Activity
    const [recentDocuments, recentActivityData] = await Promise.all([
      prisma.healthDocument.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 3,
      }),
      getDashboardRecentActivity(user.id, { type: 'ALL', page: 1, limit: 8 }),
    ]);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
        profile,
        journey,
        overview: {
          weight: latestWeight
            ? {
                value: latestWeight.value,
                unit: latestWeight.unit,
                recordedAt: latestWeight.recordedAt,
                notes: latestWeight.notes,
              }
            : null,
          bloodPressure: latestBP
            ? {
                systolic: latestBP.systolic || latestBP.value,
                diastolic: latestBP.diastolic,
                unit: latestBP.unit,
                recordedAt: latestBP.recordedAt,
                context: latestBP.context,
              }
            : null,
          bloodGlucose: latestGlucose
            ? {
                value: latestGlucose.value,
                unit: latestGlucose.unit,
                recordedAt: latestGlucose.recordedAt,
                context: latestGlucose.context,
              }
            : null,
          heartRate: latestHeartRate
            ? {
                value: latestHeartRate.value,
                unit: latestHeartRate.unit,
                recordedAt: latestHeartRate.recordedAt,
              }
            : null,
          water: {
            todayMl: waterSummary.plainWaterMl,
            todayPlainWaterMl: waterSummary.plainWaterMl,
            todayOtherBeverageMl: waterSummary.otherBeverageMl,
            goalMl: waterSummary.dailyTargetMl,
            remainingMl: waterSummary.remainingMl,
            progressPercentage: waterSummary.progressPercentage,
            entriesCount: waterSummary.recordsCount,
            isDisabled: waterSummary.isDisabled,
            recentEntries: todayWaterEntries.slice(0, 5),
          },
          nutrition: {
            todayCalories,
            todayProtein,
            todayCarbs,
            todayFat,
            todayFiber,
            goalCalories,
            goalProtein,
            goalCarbs,
            goalFat,
            goalFiber,
            entriesCount: todayNutritionEntries.length,
            goalProgress: {
              calories: calculateGoalProgress(todayCalories, goalCalories),
              protein: calculateGoalProgress(todayProtein, goalProtein),
              carbs: calculateGoalProgress(todayCarbs, goalCarbs),
              fat: calculateGoalProgress(todayFat, goalFat),
              fiber: calculateGoalProgress(todayFiber, goalFiber),
            },
            recentEntries: todayNutritionEntries.slice(0, 5),
          },
          sleep: latestSleep
            ? {
                durationHours: (latestSleep.durationMinutes / 60).toFixed(1),
                durationMinutes: latestSleep.durationMinutes,
                quality: latestSleep.quality,
                date: latestSleep.date,
                averageMinutes: avgSleepMinutes,
                averageHours: (avgSleepMinutes / 60).toFixed(1),
                goalMinutes: sleepGoalMinutes,
                goalProgress: calculateSleepGoalProgress(latestSleep.durationMinutes, sleepGoalMinutes),
                recentSessions: recentSleepRecords.slice(0, 3),
              }
            : {
                durationHours: null,
                durationMinutes: null,
                quality: null,
                date: null,
                averageMinutes: 0,
                averageHours: '0.0',
                goalMinutes: sleepGoalMinutes,
                goalProgress: null,
                recentSessions: [],
              },
          symptomsCount: recentSymptoms.length,
          activeMedicinesCount: activeMedicines.length,
          upcomingAppointmentsCount: upcomingAppointments.length,
          activeGoalsCount: activeGoals.length,
          unreadNotifications,
        },
        recentSymptoms,
        activeMedicines,
        upcomingAppointments,
        activeGoals,
        recentDocuments,
        measurementSummary,
        // Phase 6 structured top-level summary objects
        measurements: measurementSummary.byType,
        nutrition: {
          todayCalories,
          todayProtein,
          todayCarbs,
          todayFat,
          todayFiber,
          goalCalories,
          goalProtein,
          goalCarbs,
          goalFat,
          goalFiber,
          entriesCount: todayNutritionEntries.length,
          goalProgress: {
            calories: calculateGoalProgress(todayCalories, goalCalories),
            protein: calculateGoalProgress(todayProtein, goalProtein),
            carbs: calculateGoalProgress(todayCarbs, goalCarbs),
            fat: calculateGoalProgress(todayFat, goalFat),
            fiber: calculateGoalProgress(todayFiber, goalFiber),
          },
          recentEntries: todayNutritionEntries.slice(0, 5),
        },
        hydration: {
          todayPlainWaterMl: waterSummary.plainWaterMl,
          todayOtherBeverageMl: waterSummary.otherBeverageMl,
          goalMl: waterSummary.dailyTargetMl,
          remainingMl: waterSummary.remainingMl,
          progressPercentage: waterSummary.progressPercentage,
          entriesCount: waterSummary.recordsCount,
          isDisabled: waterSummary.isDisabled,
          recentEntries: todayWaterEntries.slice(0, 5),
        },
        sleep: latestSleep
          ? {
              durationHours: (latestSleep.durationMinutes / 60).toFixed(1),
              durationMinutes: latestSleep.durationMinutes,
              quality: latestSleep.quality,
              date: latestSleep.date,
              averageMinutes: avgSleepMinutes,
              averageHours: (avgSleepMinutes / 60).toFixed(1),
              goalMinutes: sleepGoalMinutes,
              goalProgress: calculateSleepGoalProgress(latestSleep.durationMinutes, sleepGoalMinutes),
              recentSessions: recentSleepRecords.slice(0, 3),
            }
          : null,
        goals: {
          nutrition: nutritionGoal || null,
          hydration: hydrationGoal || null,
          sleep: sleepGoal || null,
          wellnessGoals: activeGoals,
        },
        recentActivity: recentActivityData.items,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Dashboard overview error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to retrieve dashboard overview' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'dashboard', route: '/api/dashboard/overview' });
