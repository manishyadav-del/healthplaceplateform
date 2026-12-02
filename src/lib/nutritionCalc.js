/**
 * Pure server- & client-compatible Nutrition Calculation Engine.
 * Zero framework or path-alias imports so it can be reused across API routes, UI, and unit tests.
 */

export const NUTRITION_FOOD_CATEGORIES = [
  'Fruits',
  'Vegetables',
  'Dairy products',
  'Eggs',
  'Grains',
  'Pulses and legumes',
  'Nuts and seeds',
  'Indian meals',
  'Beverages',
  'Snacks',
];

export const MEAL_TYPE_MAP = {
  BREAKFAST: 'BREAKFAST',
  MORNING_SNACK: 'SNACKS',
  LUNCH: 'LUNCH',
  EVENING_SNACK: 'SNACKS',
  DINNER: 'DINNER',
  SNACKS: 'SNACKS',
  OTHER: 'OTHER',
};

export function roundNutrient(value, decimals = 1) {
  const factor = 10 ** decimals;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

/**
 * Extract numeric ml from a servingUnit string like "1 cup (240ml)" when applicable.
 */
function extractMlFromServingUnit(servingUnit) {
  if (!servingUnit || typeof servingUnit !== 'string') return null;
  const match = servingUnit.match(/(\d+(?:\.\d+)?)\s*ml/i);
  return match ? Number(match[1]) : null;
}

/**
 * Calculate nutrients from a FoodItem reference record and consumed quantity/unit.
 * Never assumes 1 ml = 1 g for arbitrary solid foods.
 *
 * @param {object} foodItem
 * @param {number} quantity
 * @param {string} [requestedUnit]
 * @returns {{ calories: number, protein: number, carbohydrates: number, fat: number, fiber: number, servingUnit: string }}
 */
export function calculateNutritionFromFood(foodItem, quantity, requestedUnit) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Consumed quantity must be a positive number');
  }

  const refQty = Number(foodItem.referenceQuantity || foodItem.servingSize || 1);
  if (!Number.isFinite(refQty) || refQty <= 0) {
    throw new Error('Food item reference quantity is invalid');
  }

  const refUnit = (foodItem.referenceUnit || 'serving').toLowerCase();
  const unit = (requestedUnit || foodItem.servingUnit || 'serving').trim();
  const unitLower = unit.toLowerCase();

  let ratio;

  if (unitLower === 'g' || unitLower === 'gram' || unitLower === 'grams') {
    if (refUnit === 'g') {
      ratio = qty / refQty;
    } else if (refUnit === 'serving' && foodItem.servingWeightGrams > 0 && !/ml/i.test(foodItem.servingUnit || '')) {
      ratio = qty / (Number(foodItem.servingWeightGrams) * refQty);
    } else {
      throw new Error(`Gram conversion is not defined for "${foodItem.name}"`);
    }
  } else if (unitLower === 'ml' || unitLower === 'millilitre' || unitLower === 'milliliter') {
    if (refUnit === 'ml') {
      ratio = qty / refQty;
    } else {
      const mlPerServing = extractMlFromServingUnit(foodItem.servingUnit);
      if (refUnit === 'serving' && mlPerServing && mlPerServing > 0) {
        ratio = qty / (mlPerServing * refQty);
      } else {
        throw new Error(`Millilitre conversion is not defined for "${foodItem.name}"`);
      }
    }
  } else {
    // Serving-based quantity (e.g. "serving", "1 piece (35g)", etc.)
    if (refUnit === 'serving') {
      ratio = qty / refQty;
    } else if (refUnit === 'g' && foodItem.servingWeightGrams > 0) {
      ratio = (qty * Number(foodItem.servingWeightGrams)) / refQty;
    } else if (refUnit === 'ml') {
      const mlPerServing = extractMlFromServingUnit(foodItem.servingUnit);
      if (mlPerServing && mlPerServing > 0) {
        ratio = (qty * mlPerServing) / refQty;
      } else {
        ratio = qty / refQty;
      }
    } else {
      ratio = qty / refQty;
    }
  }

  return {
    calories: roundNutrient(Number(foodItem.calories) * ratio, 1),
    protein: roundNutrient(Number(foodItem.protein) * ratio, 1),
    carbohydrates: roundNutrient(Number(foodItem.carbohydrates) * ratio, 1),
    fat: roundNutrient(Number(foodItem.fat) * ratio, 1),
    fiber: roundNutrient(Number(foodItem.fiber || 0) * ratio, 1),
    servingUnit: unit,
  };
}

/**
 * Safely compute progress percentage = (consumed / goal) * 100.
 */
export function calculateGoalProgress(consumed, goalAmount) {
  const goal = Number(goalAmount);
  if (!Number.isFinite(goal) || goal <= 0) {
    return null;
  }
  const c = Number(consumed) || 0;
  return roundNutrient((c / goal) * 100, 1);
}

/**
 * Format a Date into YYYY-MM-DD in the user's configured IANA timezone
 * to prevent off-by-one day errors around midnight or DST boundaries.
 */
export function formatDateKeyInTimezone(dateInput, timeZone = 'UTC') {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid date provided');
  }
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    return d.toISOString().split('T')[0];
  }
}
