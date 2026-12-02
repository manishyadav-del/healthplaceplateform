/**
 * Phase 3 Automated QA & Security Test Suite: Nutrition Tracking Module
 * Tests calculation engine, food library, meal diary CRUD, historical snapshots,
 * daily/weekly analytics, goals, dashboard integration, and cross-user isolation.
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  calculateNutritionFromFood,
  calculateGoalProgress,
  formatDateKeyInTimezone,
} from '../src/lib/nutritionCalc.js';
import { foodItemSchema, nutritionEntrySchema } from '../src/lib/validations.js';

const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

async function runNutritionTests() {
  console.log('================================================================');
  console.log('Phase 3 QA: Nutrition Calculation, Food Library, API & Security');
  console.log('================================================================');

  const ts = Date.now();
  let userA = null;
  let userB = null;

  try {
    // -------------------------------------------------------------
    // 1. Calculation Engine & Validation Unit Tests
    // -------------------------------------------------------------
    const per100gFood = {
      name: 'Greek Yogurt',
      servingUnit: '100g',
      servingSize: 1,
      referenceQuantity: 100,
      referenceUnit: 'g',
      servingWeightGrams: 150,
      calories: 100,
      protein: 10,
      carbohydrates: 4,
      fat: 5,
      fiber: 0,
    };

    const calc150g = calculateNutritionFromFood(per100gFood, 150, 'g');
    assert(
      calc150g.calories === 150 &&
        calc150g.protein === 15 &&
        calc150g.carbohydrates === 6 &&
        calc150g.fat === 7.5 &&
        calc150g.fiber === 0,
      '1. Calculation engine computes exact calories, protein, carbs, fat, fibre for 150g'
    );

    const calcServing = calculateNutritionFromFood(per100gFood, 2, 'serving');
    assert(
      calcServing.calories === 300 && calcServing.protein === 30,
      '1. Serving-to-gram conversion accurately scales nutrition'
    );

    let mlRejected = false;
    try {
      calculateNutritionFromFood(per100gFood, 100, 'ml');
    } catch {
      mlRejected = true;
    }
    assert(mlRejected, '1. Rejects ml conversion for solid food (never assumes 1ml = 1g)');

    let zeroRejected = false;
    try {
      calculateNutritionFromFood(per100gFood, 0, 'g');
    } catch {
      zeroRejected = true;
    }
    assert(zeroRejected, '1. Rejects zero or negative quantity');

    assert(calculateGoalProgress(1000, 2000) === 50, '1. Goal progress calculation returns 50%');
    assert(calculateGoalProgress(500, 0) === null, '1. Goal progress safely handles zero goal');

    const tzKey = formatDateKeyInTimezone('2026-12-01T20:00:00.000Z', 'Asia/Kolkata');
    assert(tzKey === '2026-12-02', '1. Timezone-aware date grouping handles midnight transition');

    const badFood = foodItemSchema.safeParse({
      name: 'Bad Food',
      servingUnit: '100g',
      calories: -50,
      protein: 5,
      carbohydrates: 10,
      fat: 2,
    });
    assert(!badFood.success, '1. Zod rejects negative nutritional values');

    const badEntry = nutritionEntrySchema.safeParse({
      foodName: 'Apple',
      quantity: -1,
      servingUnit: '1 medium',
      mealCategory: 'SNACKS',
      calories: 95,
      protein: 0.5,
      carbohydrates: 25,
      fat: 0.3,
      date: new Date().toISOString(),
    });
    assert(!badEntry.success, '1. Zod rejects negative quantity on meal entry');

    // -------------------------------------------------------------
    // 2. Setup Two Isolated Users
    // -------------------------------------------------------------
    const passwordHash = await bcrypt.hash('NutritionTest123!', 10);
    userA = await prisma.user.create({
      data: { email: `nutr_a_${ts}@healthplatform.org`, passwordHash, name: 'Nutrition User A' },
    });
    userB = await prisma.user.create({
      data: { email: `nutr_b_${ts}@healthplatform.org`, passwordHash, name: 'Nutrition User B' },
    });

    const baseUrl = process.env.TEST_BASE_URL || 'http://127.0.0.1:3100';
    console.log(`--- Running HTTP API & Security Tests against ${baseUrl} ---`);

    // -------------------------------------------------------------
    // 3. Authentication & Header Checks
    // -------------------------------------------------------------
    const unauthFoods = await fetch(`${baseUrl}/api/journey/foods`);
    assert(unauthFoods.status === 401, '2. Unauthenticated GET /api/journey/foods returns 401');

    const unauthNutr = await fetch(`${baseUrl}/api/journey/nutrition`);
    assert(unauthNutr.status === 401, '2. Unauthenticated GET /api/journey/nutrition returns 401');

    const loginA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userA.email, password: 'NutritionTest123!' }),
    });
    const cookieA = loginA.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginA.ok && cookieA.includes('health_session_token='), '2. User A authenticated');

    const loginB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userB.email, password: 'NutritionTest123!' }),
    });
    const cookieB = loginB.headers.get('set-cookie')?.split(';')[0] || '';
    assert(loginB.ok && cookieB.includes('health_session_token='), '2. User B authenticated');

    // -------------------------------------------------------------
    // 4. Food Library Tests
    // -------------------------------------------------------------
    const searchRes = await fetch(`${baseUrl}/api/journey/foods?search=Roti&category=Grains`, {
      headers: { Cookie: cookieA },
    });
    const searchJson = await searchRes.json();
    assert(
      searchRes.status === 200 &&
        searchJson.foods?.some((f) => f.name.includes('Roti')) &&
        searchRes.headers.get('cache-control') === 'no-store',
      '3. Food library search and category filter work with Cache-Control: no-store'
    );

    const verifiedFood = searchJson.foods[0];

    const detailRes = await fetch(`${baseUrl}/api/journey/foods/${verifiedFood.id}`, {
      headers: { Cookie: cookieA },
    });
    assert(detailRes.status === 200, '3. Retrieve verified food details');

    const editVerifiedRes = await fetch(`${baseUrl}/api/journey/foods/${verifiedFood.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ calories: 999 }),
    });
    assert(editVerifiedRes.status === 403, '3. Prevents unauthorized modification of verified shared food (403)');

    // Create custom food as User A
    const createCustomRes = await fetch(`${baseUrl}/api/journey/foods`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        userId: userB.id, // Attempted spoofing
        name: 'Homemade Besan Chilla',
        category: 'Indian meals',
        servingUnit: '1 chilla (80g)',
        servingSize: 1,
        referenceQuantity: 1,
        referenceUnit: 'serving',
        servingWeightGrams: 80,
        calories: 140,
        protein: 6.5,
        carbohydrates: 18.0,
        fat: 4.5,
        fiber: 3.0,
      }),
    });
    const customJson = await createCustomRes.json();
    assert(
      createCustomRes.status === 201 &&
        customJson.food?.userId === userA.id &&
        customJson.food?.isVerified === false,
      '3. Custom food created under session userId with isVerified=false'
    );
    const customFoodId = customJson.food.id;

    // User B cannot edit User A's custom food
    const bEditCustom = await fetch(`${baseUrl}/api/journey/foods/${customFoodId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ calories: 500 }),
    });
    assert(bEditCustom.status === 404, '3. Security: User B cannot modify User A custom food (404)');

    // -------------------------------------------------------------
    // 5. Nutrition Entry Server Calculation & Snapshot Consistency
    // -------------------------------------------------------------
    const todayIso = new Date().toISOString();
    const createMealRes = await fetch(`${baseUrl}/api/journey/nutrition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        userId: userB.id, // Spoofed
        foodItemId: customFoodId,
        quantity: 2,
        servingUnit: '1 chilla (80g)',
        mealCategory: 'BREAKFAST',
        calories: 9999, // Client spoofed total — MUST be ignored by server!
        protein: 999,
        carbohydrates: 999,
        fat: 999,
        date: todayIso,
      }),
    });
    const mealJson = await createMealRes.json();
    assert(
      createMealRes.status === 201 &&
        mealJson.entry?.userId === userA.id &&
        mealJson.entry?.calories === 280 &&
        mealJson.entry?.protein === 13,
      '4. Server recalculates calories (280) & protein (13g) ignoring spoofed client totals'
    );
    const entryId = mealJson.entry.id;

    // Delete custom food and verify historical NutritionEntry snapshot remains intact
    const delCustomRes = await fetch(`${baseUrl}/api/journey/foods/${customFoodId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(delCustomRes.status === 200, '4. Custom food deleted cleanly');

    const getEntryAfterFoodDel = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      headers: { Cookie: cookieA },
    });
    const afterFoodDelJson = await getEntryAfterFoodDel.json();
    assert(
      getEntryAfterFoodDel.status === 200 &&
        afterFoodDelJson.entry?.foodName === 'Homemade Besan Chilla' &&
        afterFoodDelJson.entry?.calories === 280 &&
        afterFoodDelJson.entry?.foodItemId === null,
      '4. Historical meal snapshot preserved after referenced custom food deletion'
    );

    // Reject invalid foodItemId
    const invalidFoodRef = await fetch(`${baseUrl}/api/journey/nutrition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        foodItemId: 'non-existent-food-id',
        quantity: 1,
        servingUnit: 'serving',
        mealCategory: 'LUNCH',
        date: todayIso,
      }),
    });
    assert(invalidFoodRef.status === 404, '4. Rejects invalid foodItemId reference with 404');

    // Update meal entry via PATCH (server recalculates when linked to verifiedFood)
    const patchEntryRes = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        foodItemId: verifiedFood.id,
        quantity: 3,
        servingUnit: verifiedFood.servingUnit,
      }),
    });
    const patchEntryJson = await patchEntryRes.json();
    assert(
      patchEntryRes.status === 200 &&
        patchEntryJson.entry?.calories === Math.round(verifiedFood.calories * 3 * 10) / 10,
      '4. PATCH recalculates nutritional values on server'
    );

    // Filter by mealType & retrieve weekly summary
    const listRes = await fetch(
      `${baseUrl}/api/journey/nutrition?mealType=BREAKFAST&summary=weekly`,
      { headers: { Cookie: cookieA } }
    );
    const listJson = await listRes.json();
    assert(
      listRes.status === 200 &&
        listJson.entries?.length === 1 &&
        listJson.analytics?.weeklySummary?.totalMealsRecorded >= 1,
      '4. GET supports mealType filter and weekly analytics summary'
    );

    // -------------------------------------------------------------
    // 6. Cross-User Isolation on Nutrition Entries
    // -------------------------------------------------------------
    const bReadEntry = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      headers: { Cookie: cookieB },
    });
    assert(bReadEntry.status === 404, '5. Security: User B cannot read User A meal entry (404)');

    const bPatchEntry = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieB },
      body: JSON.stringify({ notes: 'Hacked' }),
    });
    assert(bPatchEntry.status === 404, '5. Security: User B cannot PATCH User A meal entry (404)');

    const bDeleteEntry = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieB },
    });
    assert(bDeleteEntry.status === 404, '5. Security: User B cannot DELETE User A meal entry (404)');

    // -------------------------------------------------------------
    // 7. Nutrition Goals & Dashboard Integration
    // -------------------------------------------------------------
    const setGoalRes = await fetch(`${baseUrl}/api/journey/nutrition/goals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({
        dailyCalories: 2200,
        dailyProtein: 80,
        dailyCarbohydrates: 250,
        dailyFats: 70,
        dailyFibre: 35,
      }),
    });
    const setGoalJson = await setGoalRes.json();
    assert(
      setGoalRes.status === 200 && setGoalJson.goal?.calorieTarget === 2200,
      '6. POST /api/journey/nutrition/goals saves user nutrition targets'
    );

    const overviewRes = await fetch(`${baseUrl}/api/dashboard/overview`, {
      headers: { Cookie: cookieA },
    });
    const overviewJson = await overviewRes.json();
    assert(
      overviewRes.status === 200 &&
        overviewJson.overview?.nutrition?.todayCalories > 0 &&
        overviewJson.overview?.nutrition?.goalCalories === 2200 &&
        overviewJson.overview?.nutrition?.goalProgress?.calories > 0 &&
        Array.isArray(overviewJson.overview?.nutrition?.recentEntries) &&
        overviewJson.overview?.nutrition?.recentEntries.length >= 1,
      '6. GET /api/dashboard/overview returns real nutrition totals, goals, progress, and recentEntries'
    );

    const delEntryRes = await fetch(`${baseUrl}/api/journey/nutrition/${entryId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieA },
    });
    assert(delEntryRes.status === 200, '6. Owner deletes meal entry cleanly');

    console.log('================================================================');
    console.log(`Phase 3 Nutrition QA Results: ${passed} PASSED, ${failed} FAILED`);
    console.log('================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Nutrition test execution error:', err);
    process.exit(1);
  } finally {
    if (userA) await prisma.user.delete({ where: { id: userA.id } }).catch(() => {});
    if (userB) await prisma.user.delete({ where: { id: userB.id } }).catch(() => {});
    await prisma.$disconnect();
  }
}

runNutritionTests();
