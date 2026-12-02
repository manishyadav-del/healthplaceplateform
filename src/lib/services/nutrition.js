import prisma from '@/lib/db';
import {
  calculateNutritionFromFood,
  calculateGoalProgress,
  formatDateKeyInTimezone,
  roundNutrient,
} from '@/lib/nutritionCalc';

const DEFAULT_GOAL = {
  calorieTarget: 2000,
  proteinTarget: 60,
  carbTarget: 250,
  fatTarget: 60,
  fiberTarget: 30,
};

/**
 * Resolve & validate NutritionEntry fields on the server.
 * When foodItemId is provided, nutritional totals are always computed server-side
 * from the verified or user-owned FoodItem record (never trusting client totals).
 */
export async function resolveNutritionEntryPayload(userId, input, existing = null) {
  const effectiveFoodItemId =
    input.foodItemId !== undefined ? input.foodItemId : existing?.foodItemId || null;

  const quantity = Number(input.quantity ?? existing?.quantity ?? 1);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw Object.assign(new Error('Quantity must be a positive number'), { status: 400 });
  }

  const mealCategory = input.mealCategory || input.mealType || existing?.mealCategory || 'OTHER';
  const dateRaw = input.date || input.consumedAt || existing?.date;
  const parsedDate = new Date(dateRaw);
  if (Number.isNaN(parsedDate.getTime())) {
    throw Object.assign(new Error('Valid consumption date is required'), { status: 400 });
  }

  const notes = input.notes !== undefined ? input.notes : existing?.notes ?? null;

  if (effectiveFoodItemId) {
    const foodItem = await prisma.foodItem.findFirst({
      where: {
        id: effectiveFoodItemId,
        OR: [{ isVerified: true }, { userId }],
      },
    });

    if (!foodItem) {
      throw Object.assign(new Error('Referenced food item not found or unauthorized'), { status: 404 });
    }

    const requestedUnit = input.servingUnit || existing?.servingUnit || foodItem.servingUnit;
    let calculated;
    try {
      calculated = calculateNutritionFromFood(foodItem, quantity, requestedUnit);
    } catch (calcErr) {
      throw Object.assign(new Error(calcErr.message), { status: 400 });
    }

    return {
      foodItemId: foodItem.id,
      foodName: foodItem.name,
      quantity,
      servingUnit: calculated.servingUnit,
      mealCategory,
      calories: calculated.calories,
      protein: calculated.protein,
      carbohydrates: calculated.carbohydrates,
      fat: calculated.fat,
      fiber: calculated.fiber,
      date: parsedDate,
      notes,
    };
  }

  // Ad-hoc custom entry without foodItemId: store explicit validated snapshot
  const foodName = (input.foodName || input.foodNameSnapshot || existing?.foodName || '').trim();
  if (!foodName) {
    throw Object.assign(new Error('Food name is required'), { status: 400 });
  }

  const servingUnit = (input.servingUnit || existing?.servingUnit || 'serving').trim();
  const calories = roundNutrient(input.calories ?? existing?.calories ?? 0, 1);
  const protein = roundNutrient(input.protein ?? existing?.protein ?? 0, 1);
  const carbohydrates = roundNutrient(input.carbohydrates ?? existing?.carbohydrates ?? 0, 1);
  const fat = roundNutrient(input.fat ?? input.fats ?? existing?.fat ?? 0, 1);
  const fiber = roundNutrient(input.fiber ?? input.fibre ?? existing?.fiber ?? 0, 1);

  return {
    foodItemId: null,
    foodName,
    quantity,
    servingUnit,
    mealCategory,
    calories,
    protein,
    carbohydrates,
    fat,
    fiber,
    date: parsedDate,
    notes,
  };
}

/**
 * Compute daily & 7-day weekly nutrition analytics grouped by the user's timezone.
 */
export async function getNutritionAnalytics(userId, targetDateInput, timeZone = 'UTC') {
  const targetDate = targetDateInput ? new Date(targetDateInput) : new Date();
  if (Number.isNaN(targetDate.getTime())) {
    throw Object.assign(new Error('Invalid target date'), { status: 400 });
  }

  const targetDayKey = formatDateKeyInTimezone(targetDate, timeZone);

  // Fetch a 9-day window around targetDate so timezone offsets never clip boundary days
  const windowStart = new Date(targetDate.getTime() - 8 * 24 * 60 * 60 * 1000);
  const windowEnd = new Date(targetDate.getTime() + 2 * 24 * 60 * 60 * 1000);

  const [goal, entries] = await Promise.all([
    prisma.nutritionGoal.findUnique({ where: { userId } }),
    prisma.nutritionEntry.findMany({
      where: {
        userId,
        date: { gte: windowStart, lte: windowEnd },
      },
      orderBy: { date: 'desc' },
    }),
  ]);

  const effectiveGoal = goal || DEFAULT_GOAL;

  // Build 7-day map ending at targetDayKey
  const dayKeys = [];
  const [y, m, d] = targetDayKey.split('-').map(Number);
  const baseUtc = Date.UTC(y, m - 1, d, 12, 0, 0);
  const dayMap = {};

  for (let i = 6; i >= 0; i--) {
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
      calories: 0,
      protein: 0,
      carbohydrates: 0,
      fat: 0,
      fiber: 0,
      mealCount: 0,
    };
  }

  const dayEntries = [];

  for (const entry of entries) {
    const key = formatDateKeyInTimezone(entry.date, timeZone);
    if (key === targetDayKey) {
      dayEntries.push(entry);
    }
    if (dayMap[key]) {
      dayMap[key].calories = roundNutrient(dayMap[key].calories + entry.calories, 1);
      dayMap[key].protein = roundNutrient(dayMap[key].protein + entry.protein, 1);
      dayMap[key].carbohydrates = roundNutrient(dayMap[key].carbohydrates + entry.carbohydrates, 1);
      dayMap[key].fat = roundNutrient(dayMap[key].fat + entry.fat, 1);
      dayMap[key].fiber = roundNutrient(dayMap[key].fiber + entry.fiber, 1);
      dayMap[key].mealCount += 1;
    }
  }

  const totals = dayEntries.reduce(
    (acc, item) => ({
      calories: roundNutrient(acc.calories + item.calories, 1),
      protein: roundNutrient(acc.protein + item.protein, 1),
      carbohydrates: roundNutrient(acc.carbohydrates + item.carbohydrates, 1),
      fat: roundNutrient(acc.fat + item.fat, 1),
      fiber: roundNutrient(acc.fiber + item.fiber, 1),
    }),
    { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 }
  );

  const mealBreakdown = {
    BREAKFAST: { calories: 0, protein: 0, items: [] },
    MORNING_SNACK: { calories: 0, protein: 0, items: [] },
    LUNCH: { calories: 0, protein: 0, items: [] },
    EVENING_SNACK: { calories: 0, protein: 0, items: [] },
    DINNER: { calories: 0, protein: 0, items: [] },
    SNACKS: { calories: 0, protein: 0, items: [] },
    OTHER: { calories: 0, protein: 0, items: [] },
  };

  for (const entry of dayEntries) {
    const cat = mealBreakdown[entry.mealCategory] ? entry.mealCategory : 'OTHER';
    mealBreakdown[cat].calories = roundNutrient(mealBreakdown[cat].calories + entry.calories, 1);
    mealBreakdown[cat].protein = roundNutrient(mealBreakdown[cat].protein + entry.protein, 1);
    mealBreakdown[cat].items.push(entry);
  }

  const history = dayKeys.map((k) => dayMap[k]);
  const totalMealsWeek = history.reduce((sum, h) => sum + h.mealCount, 0);
  const sumCalWeek = history.reduce((sum, h) => sum + h.calories, 0);
  const sumProWeek = history.reduce((sum, h) => sum + h.protein, 0);
  const activeDays = history.filter((h) => h.mealCount > 0).length || 1;

  const progress = {
    calories: calculateGoalProgress(totals.calories, effectiveGoal.calorieTarget),
    protein: calculateGoalProgress(totals.protein, effectiveGoal.proteinTarget),
    carbohydrates: calculateGoalProgress(totals.carbohydrates, effectiveGoal.carbTarget),
    fat: calculateGoalProgress(totals.fat, effectiveGoal.fatTarget),
    fiber: calculateGoalProgress(totals.fiber, effectiveGoal.fiberTarget),
  };

  return {
    date: targetDayKey,
    totals,
    mealBreakdown,
    goal: effectiveGoal,
    progress,
    history,
    weeklySummary: {
      totalMealsRecorded: totalMealsWeek,
      averageDailyCalories: roundNutrient(sumCalWeek / 7, 1),
      averageDailyProtein: roundNutrient(sumProWeek / 7, 1),
      activeDaysCount: history.filter((h) => h.mealCount > 0).length,
      activeDayAverageCalories: roundNutrient(sumCalWeek / activeDays, 1),
    },
  };
}

/**
 * Normalize nutrition goal response shape for both existing and Phase 3 consumers.
 */
export function formatGoalResponse(goal) {
  const g = goal || DEFAULT_GOAL;
  return {
    ...g,
    dailyCalories: g.calorieTarget,
    dailyProtein: g.proteinTarget,
    dailyCarbohydrates: g.carbTarget,
    dailyFats: g.fatTarget,
    dailyFibre: g.fiberTarget,
  };
}
