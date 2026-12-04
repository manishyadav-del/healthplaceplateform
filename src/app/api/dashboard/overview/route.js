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

    // Execute all independent user queries in parallel to eliminate sequential DB waterfalls
    const [
      profile,
      journey,
      measurementSummary,
      recentSymptoms,
      activeMedicines,
      upcomingAppointments,
      waterWindowEntries,
      hydrationGoal,
      todayNutritionEntries,
      nutritionGoal,
      recentSleepRecords,
      sleepGoal,
      activeGoals,
      unreadNotifications,
      recentDocuments,
      recentActivityData,
    ] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id } }),
      prisma.healthJourney.findUnique({ where: { userId: user.id } }),
      getUserMeasurementSummary(user.id),
      prisma.symptom.findMany({
        where: { userId: user.id },
        orderBy: { onsetDate: 'desc' },
        take: 4,
        select: {
          id: true,
          name: true,
          severity: true,
          severityScore: true,
          status: true,
          onsetDate: true,
          bodyLocation: true,
        },
      }),
      prisma.medicine.findMany({
        where: { userId: user.id, isActive: true },
        orderBy: { startDate: 'desc' },
        take: 4,
        select: {
          id: true,
          name: true,
          dosage: true,
          frequency: true,
          purpose: true,
          startDate: true,
          isActive: true,
        },
      }),
      prisma.appointment.findMany({
        where: {
          userId: user.id,
          appointmentDate: { gte: todayStart },
        },
        orderBy: { appointmentDate: 'asc' },
        take: 3,
        select: {
          id: true,
          doctorName: true,
          clinicOrHospital: true,
          appointmentDate: true,
          appointmentTime: true,
          reason: true,
          followUpStatus: true,
        },
      }),
      prisma.waterIntake.findMany({
        where: {
          userId: user.id,
          date: { gte: waterWindowStart, lte: waterWindowEnd },
        },
        orderBy: { date: 'desc' },
        select: {
          id: true,
          amountMl: true,
          beverageType: true,
          date: true,
        },
      }),
      prisma.hydrationGoal.findUnique({ where: { userId: user.id } }),
      prisma.nutritionEntry.findMany({
        where: {
          userId: user.id,
          date: { gte: todayStart, lte: todayEnd },
        },
        orderBy: { date: 'desc' },
        select: {
          id: true,
          foodName: true,
          mealCategory: true,
          calories: true,
          protein: true,
          carbohydrates: true,
          fat: true,
          fiber: true,
          date: true,
        },
      }),
      prisma.nutritionGoal.findUnique({ where: { userId: user.id } }),
      prisma.sleepRecord.findMany({
        where: { userId: user.id },
        orderBy: { bedtime: 'desc' },
        take: 7,
        select: {
          id: true,
          durationMinutes: true,
          quality: true,
          date: true,
          bedtime: true,
          wakeTime: true,
          isNap: true,
        },
      }),
      prisma.sleepGoal.findUnique({ where: { userId: user.id } }),
      prisma.healthGoal.findMany({
        where: { userId: user.id, isCompleted: false },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          title: true,
          description: true,
          category: true,
          progress: true,
          targetDate: true,
          isCompleted: true,
          createdAt: true,
        },
      }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      prisma.healthDocument.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 3,
        select: {
          id: true,
          title: true,
          category: true,
          fileType: true,
          fileSize: true,
          documentDate: true,
          createdAt: true,
        },
      }),
      getDashboardRecentActivity(user.id, { type: 'ALL', page: 1, limit: 8 }),
    ]);

    const latestWeight = measurementSummary.byType.WEIGHT?.latest || null;
    const latestBP = measurementSummary.byType.BLOOD_PRESSURE?.latest || null;
    const latestGlucose = measurementSummary.byType.BLOOD_GLUCOSE?.latest || null;
    const latestHeartRate = measurementSummary.byType.HEART_RATE?.latest || null;

    const todayWaterEntries = waterWindowEntries.filter(
      (item) => formatDateKeyInTimezone(item.date, timeZone) === todayKey
    );
    const waterSummary = summarizeHydrationEntries(todayWaterEntries, hydrationGoal);

    const todayCalories = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.calories, 0), 1);
    const todayProtein = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.protein, 0), 1);
    const todayCarbs = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.carbohydrates, 0), 1);
    const todayFat = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.fat, 0), 1);
    const todayFiber = roundNutrient(todayNutritionEntries.reduce((sum, item) => sum + item.fiber, 0), 1);

    const goalCalories = nutritionGoal?.calorieTarget ?? 2000;
    const goalProtein = nutritionGoal?.proteinTarget ?? 60;
    const goalCarbs = nutritionGoal?.carbTarget ?? 250;
    const goalFat = nutritionGoal?.fatTarget ?? 60;
    const goalFiber = nutritionGoal?.fiberTarget ?? 30;

    const latestSleep = recentSleepRecords[0] || null;
    const sleepGoalMinutes = sleepGoal?.targetMinutes ?? 480;
    const avgSleepMinutes =
      recentSleepRecords.length > 0
        ? Math.round(
            recentSleepRecords.reduce((sum, r) => sum + r.durationMinutes, 0) / recentSleepRecords.length
          )
        : 0;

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
