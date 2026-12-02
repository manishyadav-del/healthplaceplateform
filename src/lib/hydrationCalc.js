import { formatDateKeyInTimezone, roundNutrient } from './nutritionCalc.js';

export const BEVERAGE_TYPES = [
  { value: 'WATER', label: 'Plain Water' },
  { value: 'MILK', label: 'Milk' },
  { value: 'JUICE', label: 'Juice' },
  { value: 'HERBAL_TEA', label: 'Herbal Tea' },
  { value: 'LEMON_WATER', label: 'Lemon / Electrolyte Water' },
  { value: 'GREEN_TEA', label: 'Green Tea' },
  { value: 'COCONUT_WATER', label: 'Coconut Water' },
  { value: 'OTHER', label: 'Other Beverage' },
];

export const BEVERAGE_TYPE_VALUES = BEVERAGE_TYPES.map((b) => b.value);

/**
 * Compute hydration goal progress and remaining target from plain water intake.
 * Safely handles missing, zero, or disabled goals without dividing by zero.
 */
export function calculateHydrationProgress(plainWaterMl, dailyTargetMl, isDisabled = false) {
  const plain = Math.max(0, Number(plainWaterMl) || 0);
  const target = Number(dailyTargetMl);

  if (isDisabled || !Number.isFinite(target) || target <= 0) {
    return {
      progressPercentage: null,
      remainingMl: 0,
    };
  }

  return {
    progressPercentage: roundNutrient((plain / target) * 100, 1),
    remainingMl: Math.max(0, Math.round(target - plain)),
  };
}

/**
 * Summarize a day's hydration entries, strictly separating plain water (WATER)
 * from other beverages.
 */
export function summarizeHydrationEntries(entries = [], goal = null) {
  let plainWaterMl = 0;
  let otherBeverageMl = 0;

  for (const item of entries) {
    const amt = Number(item.amountMl) || 0;
    if ((item.beverageType || 'WATER') === 'WATER') {
      plainWaterMl += amt;
    } else {
      otherBeverageMl += amt;
    }
  }

  const dailyTargetMl = goal?.dailyTargetMl ?? 2000;
  const isDisabled = Boolean(goal?.isDisabled);
  const { progressPercentage, remainingMl } = calculateHydrationProgress(
    plainWaterMl,
    dailyTargetMl,
    isDisabled
  );

  return {
    plainWaterMl,
    otherBeverageMl,
    totalFluidMl: plainWaterMl + otherBeverageMl,
    dailyTargetMl,
    isDisabled,
    remainingMl,
    progressPercentage,
    recordsCount: entries.length,
  };
}

export { formatDateKeyInTimezone };
