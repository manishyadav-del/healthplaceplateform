import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { getUserMeasurementSummary } from '@/lib/services/measurements';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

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

    // 6. Today's Water Intake & Goal
    const todayWaterEntries = await prisma.waterIntake.findMany({
      where: {
        userId: user.id,
        date: { gte: todayStart, lte: todayEnd },
      },
    });
    const todayWaterMl = todayWaterEntries.reduce((sum, item) => sum + item.amountMl, 0);

    const hydrationGoal = await prisma.hydrationGoal.findUnique({
      where: { userId: user.id },
    });

    // 7. Today's Nutrition Intake & Goal
    const todayNutritionEntries = await prisma.nutritionEntry.findMany({
      where: {
        userId: user.id,
        date: { gte: todayStart, lte: todayEnd },
      },
    });

    const todayCalories = todayNutritionEntries.reduce((sum, item) => sum + item.calories, 0);
    const todayProtein = Math.round(todayNutritionEntries.reduce((sum, item) => sum + item.protein, 0) * 10) / 10;
    const todayCarbs = Math.round(todayNutritionEntries.reduce((sum, item) => sum + item.carbohydrates, 0) * 10) / 10;
    const todayFat = Math.round(todayNutritionEntries.reduce((sum, item) => sum + item.fat, 0) * 10) / 10;

    const nutritionGoal = await prisma.nutritionGoal.findUnique({
      where: { userId: user.id },
    });

    // 8. Latest Sleep Record
    const latestSleep = await prisma.sleepRecord.findFirst({
      where: { userId: user.id },
      orderBy: { date: 'desc' },
    });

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

    // 11. Recent Health Documents
    const recentDocuments = await prisma.healthDocument.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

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
            todayMl: todayWaterMl,
            goalMl: hydrationGoal?.dailyTargetMl || 2000,
            isDisabled: hydrationGoal?.isDisabled || false,
          },
          nutrition: {
            todayCalories,
            todayProtein,
            todayCarbs,
            todayFat,
            goalCalories: nutritionGoal?.calorieTarget || 2000,
            goalProtein: nutritionGoal?.proteinTarget || 60,
          },
          sleep: latestSleep
            ? {
                durationHours: (latestSleep.durationMinutes / 60).toFixed(1),
                quality: latestSleep.quality,
                date: latestSleep.date,
              }
            : null,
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
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Dashboard overview error:', error);
    return NextResponse.json({ error: 'Failed to retrieve dashboard overview' }, { status: 500 });
  }
}
