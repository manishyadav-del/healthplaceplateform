'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Apple,
  Utensils,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Flame,
  Dumbbell,
  Wheat,
  Droplets,
  Settings,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Copy,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { HealthTrackingTabs } from '@/components/tracking/HealthTrackingTabs';

const NutritionCharts = dynamic(
  () => import('@/components/nutrition/NutritionCharts').then((m) => m.NutritionCharts),
  {
    ssr: false,
    loading: () => <div className="h-[260px] animate-pulse rounded-2xl bg-slate-100" />,
  }
);
import {
  NUTRITION_FOOD_CATEGORIES,
  calculateNutritionFromFood,
  roundNutrient,
} from '@/lib/nutritionCalc';

const MEAL_CATEGORIES = [
  { key: 'BREAKFAST', label: 'Breakfast', timeHint: '7:00 AM – 10:00 AM' },
  { key: 'LUNCH', label: 'Lunch', timeHint: '12:30 PM – 2:30 PM' },
  { key: 'DINNER', label: 'Dinner', timeHint: '7:30 PM – 9:30 PM' },
  { key: 'SNACKS', label: 'Snacks', timeHint: 'Morning / Evening Snacks', includeKeys: ['SNACKS', 'MORNING_SNACK', 'EVENING_SNACK'] },
  { key: 'OTHER', label: 'Other', timeHint: 'Anytime' },
];

export default function NutritionPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealFilter, setMealFilter] = useState('ALL');
  const [summaryData, setSummaryData] = useState(null);
  const [foodLibrary, setFoodLibrary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Food Search & Category Browser
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Modals
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showCustomFoodModal, setShowCustomFoodModal] = useState(false);

  // Add / Edit Meal Form
  const [logForm, setLogForm] = useState({
    foodItemId: '',
    foodName: '',
    quantity: 1,
    servingUnit: 'serving',
    unitMode: 'serving', // 'serving' | 'g' | 'ml'
    mealCategory: 'BREAKFAST',
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    fiber: 0,
    time: '12:00',
    notes: '',
  });

  // Custom Food Form
  const [customFoodForm, setCustomFoodForm] = useState({
    name: '',
    description: '',
    category: 'Indian meals',
    servingUnit: '1 bowl (150g)',
    servingSize: 1,
    servingWeightGrams: 150,
    calories: '',
    protein: '',
    carbohydrates: '',
    fat: '',
    fiber: '0',
  });

  // Goal Form
  const [goalForm, setGoalForm] = useState({
    calorieTarget: 2000,
    proteinTarget: 60,
    carbTarget: 250,
    fatTarget: 60,
    fiberTarget: 30,
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const userTimezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';

  const fetchSummary = useCallback(
    async (date) => {
      try {
        setLoading(true);
        setFetchError('');
        const res = await fetch(
          `/api/journey/nutrition/summary?date=${date}&timezone=${encodeURIComponent(userTimezone)}`
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load nutrition summary');
        setSummaryData(data);
        if (data.goal) {
          setGoalForm({
            calorieTarget: data.goal.calorieTarget ?? 2000,
            proteinTarget: data.goal.proteinTarget ?? 60,
            carbTarget: data.goal.carbTarget ?? 250,
            fatTarget: data.goal.fatTarget ?? 60,
            fiberTarget: data.goal.fiberTarget ?? 30,
            notes: data.goal.notes || '',
          });
        }
      } catch (err) {
        setFetchError(err.message || 'Unable to load nutrition records');
      } finally {
        setLoading(false);
      }
    },
    [userTimezone]
  );

  const fetchFoodLibrary = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '100' });
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
      const res = await fetch(`/api/journey/foods?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setFoodLibrary(data.foods || []);
      }
    } catch (err) {
      console.error('Food library fetch error:', err);
    }
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    fetchSummary(selectedDate);
  }, [selectedDate, fetchSummary]);

  useEffect(() => {
    fetchFoodLibrary();
  }, [fetchFoodLibrary]);

  const changeDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const recalculatePreview = (food, qty, unitMode) => {
    if (!food) return null;
    try {
      const targetUnit =
        unitMode === 'serving' ? food.servingUnit : unitMode;
      return calculateNutritionFromFood(food, qty, targetUnit);
    } catch {
      return null;
    }
  };

  const handleSelectFood = (food, mealCat = logForm.mealCategory) => {
    const qty = 1;
    const calc = recalculatePreview(food, qty, 'serving');
    setEditingEntryId(null);
    setError('');
    setLogForm((prev) => ({
      ...prev,
      foodItemId: food.id,
      foodName: food.name,
      quantity: qty,
      unitMode: 'serving',
      servingUnit: calc?.servingUnit || food.servingUnit,
      mealCategory: mealCat,
      calories: calc?.calories ?? food.calories,
      protein: calc?.protein ?? food.protein,
      carbohydrates: calc?.carbohydrates ?? food.carbohydrates,
      fat: calc?.fat ?? food.fat,
      fiber: calc?.fiber ?? food.fiber ?? 0,
      notes: '',
    }));
    setShowLogModal(true);
  };

  const handleQuantityOrUnitChange = (newQty, newUnitMode = logForm.unitMode) => {
    const qty = parseFloat(newQty);
    const food = foodLibrary.find((f) => f.id === logForm.foodItemId);
    if (food && Number.isFinite(qty) && qty > 0) {
      const calc = recalculatePreview(food, qty, newUnitMode);
      if (calc) {
        setLogForm((prev) => ({
          ...prev,
          quantity: newQty,
          unitMode: newUnitMode,
          servingUnit: calc.servingUnit,
          calories: calc.calories,
          protein: calc.protein,
          carbohydrates: calc.carbohydrates,
          fat: calc.fat,
          fiber: calc.fiber,
        }));
        return;
      }
    }
    setLogForm((prev) => ({
      ...prev,
      quantity: newQty,
      unitMode: newUnitMode,
      servingUnit: newUnitMode === 'serving' ? prev.servingUnit : newUnitMode,
    }));
  };

  const openEditModal = (item) => {
    setEditingEntryId(item.id);
    setError('');
    const d = new Date(item.date);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const unitLower = (item.servingUnit || '').toLowerCase();
    const unitMode = unitLower === 'g' ? 'g' : unitLower === 'ml' ? 'ml' : 'serving';

    setLogForm({
      foodItemId: item.foodItemId || '',
      foodName: item.foodName,
      quantity: item.quantity,
      servingUnit: item.servingUnit,
      unitMode,
      mealCategory: item.mealCategory,
      calories: item.calories,
      protein: item.protein,
      carbohydrates: item.carbohydrates,
      fat: item.fat,
      fiber: item.fiber,
      time: `${hh}:${mm}`,
      notes: item.notes || '',
    });
    setShowLogModal(true);
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const qty = Number(logForm.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new Error('Quantity must be a positive number.');
      }

      const payload = {
        foodItemId: logForm.foodItemId || null,
        foodName: logForm.foodName.trim(),
        quantity: qty,
        servingUnit: logForm.unitMode === 'serving' ? logForm.servingUnit || 'serving' : logForm.unitMode,
        mealCategory: logForm.mealCategory,
        calories: Number(logForm.calories) || 0,
        protein: Number(logForm.protein) || 0,
        carbohydrates: Number(logForm.carbohydrates) || 0,
        fat: Number(logForm.fat) || 0,
        fiber: Number(logForm.fiber) || 0,
        date: new Date(`${selectedDate}T${logForm.time || '12:00'}:00`).toISOString(),
        notes: logForm.notes ? logForm.notes.trim() : null,
      };

      const endpoint = editingEntryId
        ? `/api/journey/nutrition/${editingEntryId}`
        : '/api/journey/nutrition';
      const method = editingEntryId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save meal entry');

      setSuccessMsg(editingEntryId ? 'Meal entry updated.' : 'Meal logged to diary.');
      setShowLogModal(false);
      setEditingEntryId(null);
      fetchSummary(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepeatMeal = async (item) => {
    try {
      const res = await fetch('/api/journey/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          foodItemId: item.foodItemId || null,
          foodName: item.foodName,
          quantity: Number(item.quantity) || 1,
          servingUnit: item.servingUnit || 'serving',
          mealCategory: item.mealCategory,
          calories: Number(item.calories) || 0,
          protein: Number(item.protein) || 0,
          carbohydrates: Number(item.carbohydrates) || 0,
          fat: Number(item.fat) || 0,
          fiber: Number(item.fiber) || 0,
          date: new Date().toISOString(),
          notes: item.notes ? `Repeated: ${item.notes}` : 'Repeated meal log',
        }),
      });
      if (res.ok) {
        setSuccessMsg(`Repeated "${item.foodName}".`);
        fetchSummary(selectedDate);
      }
    } catch (err) {
      setFetchError('Failed to repeat meal');
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm('Remove this food entry from your diary?')) return;
    try {
      const res = await fetch(`/api/journey/nutrition/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete entry');
      fetchSummary(selectedDate);
    } catch (err) {
      setFetchError(err.message);
    }
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/journey/nutrition/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          calorieTarget: Number(goalForm.calorieTarget),
          proteinTarget: Number(goalForm.proteinTarget),
          carbTarget: Number(goalForm.carbTarget),
          fatTarget: Number(goalForm.fatTarget),
          fiberTarget: Number(goalForm.fiberTarget),
          notes: goalForm.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save nutrition goals');
      setShowGoalModal(false);
      setSuccessMsg('Nutrition goals updated.');
      fetchSummary(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomFoodSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/journey/foods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customFoodForm.name,
          description: customFoodForm.description || null,
          category: customFoodForm.category,
          servingUnit: customFoodForm.servingUnit,
          servingSize: Number(customFoodForm.servingSize) || 1,
          referenceQuantity: 1,
          referenceUnit: 'serving',
          servingWeightGrams: customFoodForm.servingWeightGrams
            ? Number(customFoodForm.servingWeightGrams)
            : null,
          calories: Number(customFoodForm.calories),
          protein: Number(customFoodForm.protein),
          carbohydrates: Number(customFoodForm.carbohydrates),
          fat: Number(customFoodForm.fat),
          fiber: Number(customFoodForm.fiber) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add custom food');
      setShowCustomFoodModal(false);
      setSuccessMsg(`Added "${data.food.name}" to your food library.`);
      setCustomFoodForm({
        name: '',
        description: '',
        category: 'Indian meals',
        servingUnit: '1 bowl (150g)',
        servingSize: 1,
        servingWeightGrams: 150,
        calories: '',
        protein: '',
        carbohydrates: '',
        fat: '',
        fiber: '0',
      });
      fetchFoodLibrary();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const totals = summaryData?.totals || { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 };
  const goal = summaryData?.goal || { calorieTarget: 2000, proteinTarget: 60, carbTarget: 250, fatTarget: 60, fiberTarget: 30 };

  const overviewCards = [
    { label: 'Calories', consumed: totals.calories, target: goal.calorieTarget || 2000, unit: 'kcal', icon: Flame, iconColor: 'text-amber-500', barColor: 'bg-amber-500' },
    { label: 'Protein', consumed: totals.protein, target: goal.proteinTarget || 60, unit: 'g', icon: Dumbbell, iconColor: 'text-teal-600', barColor: 'bg-teal-600' },
    { label: 'Carbs', consumed: totals.carbohydrates, target: goal.carbTarget || 250, unit: 'g', icon: Wheat, iconColor: 'text-blue-500', barColor: 'bg-blue-500' },
    { label: 'Fats', consumed: totals.fat, target: goal.fatTarget || 60, unit: 'g', icon: Droplets, iconColor: 'text-rose-500', barColor: 'bg-rose-500' },
    { label: 'Fibre', consumed: totals.fiber, target: goal.fiberTarget || 30, unit: 'g', icon: Sparkles, iconColor: 'text-emerald-500', barColor: 'bg-emerald-500' },
  ];

  const selectedFoodObj = foodLibrary.find((f) => f.id === logForm.foodItemId) || null;
  const canUseGrams =
    selectedFoodObj &&
    (selectedFoodObj.referenceUnit === 'g' ||
      (selectedFoodObj.servingWeightGrams > 0 && !/ml/i.test(selectedFoodObj.servingUnit || '')));
  const canUseMl =
    selectedFoodObj &&
    (selectedFoodObj.referenceUnit === 'ml' || /ml/i.test(selectedFoodObj.servingUnit || ''));

  const visibleMealGroups = MEAL_CATEGORIES.filter(
    (c) => mealFilter === 'ALL' || c.key === mealFilter
  );

  return (
    <DashboardLayout>
      <HealthTrackingTabs />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Nutrition & Food Diary</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
                Daily Macros
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Search verified Indian & international foods, log meals with server-calculated nutrition, and track daily & weekly goals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowGoalModal(true)}>
              <Settings className="w-4 h-4 mr-1.5" /> Nutrition Goals
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowCustomFoodModal(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Custom Food
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditingEntryId(null);
                setError('');
                setLogForm({
                  foodItemId: '',
                  foodName: '',
                  quantity: 1,
                  servingUnit: 'serving',
                  unitMode: 'serving',
                  mealCategory: 'BREAKFAST',
                  calories: 0,
                  protein: 0,
                  carbohydrates: 0,
                  fat: 0,
                  fiber: 0,
                  time: '12:00',
                  notes: '',
                });
                setShowLogModal(true);
              }}
            >
              <Utensils className="w-4 h-4 mr-1.5" /> Log Meal
            </Button>
          </div>
        </div>

        {/* Non-clinical disclaimer */}
        <div className="p-3 bg-blue-50 border border-blue-200/80 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
          <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <span>
            Nutritional totals are calculated from food reference databases and user-entered targets for personal self-tracking, not clinical dietary prescriptions.
          </span>
        </div>

        {successMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between">
            <span>{successMsg}</span>
            <button onClick={() => setSuccessMsg('')} className="text-emerald-700 font-semibold hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {fetchError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
            <span>{fetchError}</span>
            <button onClick={() => fetchSummary(selectedDate)} className="text-rose-700 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Date & Meal Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
          <div className="flex items-center gap-2">
            <button onClick={() => changeDate(-1)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100" title="Previous Day">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <Calendar className="w-4 h-4 text-teal-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-semibold text-slate-900 border-none bg-transparent focus:ring-0 cursor-pointer"
            />
            <button onClick={() => changeDate(1)} className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100" title="Next Day">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {['ALL', 'BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS'].map((m) => (
              <button
                key={m}
                onClick={() => setMealFilter(m)}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  mealFilter === m ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {m === 'ALL' ? 'All Meals' : m.charAt(0) + m.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* A. Nutrition Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {overviewCards.map((c) => {
            const Icon = c.icon;
            const pct = c.target > 0 ? Math.min(Math.round((c.consumed / c.target) * 100), 100) : 0;
            const rawPct = c.target > 0 ? Math.round((c.consumed / c.target) * 100) : 0;
            const remaining = roundNutrient(Math.max(0, c.target - c.consumed), 1);

            return (
              <Card key={c.label} className="p-4 border-slate-200">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
                  <span>{c.label}</span>
                  <Icon className={`w-4 h-4 ${c.iconColor}`} />
                </div>
                <div className="mt-2">
                  <div className="text-xl font-bold text-slate-900">
                    {c.consumed}
                    <span className="text-xs font-normal text-slate-400">
                      {' '}/ {c.target} {c.unit}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                    <div className={`${c.barColor} h-full rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {rawPct}% • {remaining > 0 ? `${remaining} ${c.unit} left` : 'Target reached'}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>

        {/* B. Searchable Food Library */}
        <Card className="p-4 border-slate-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Apple className="w-4 h-4 text-teal-600" /> Search Food Library ({foodLibrary.length} items)
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search roti, dal, paneer, oats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-2.5 py-1 rounded-full font-medium transition ${
                selectedCategory === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {NUTRITION_FOOD_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-full font-medium transition ${
                  selectedCategory === cat ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
            {foodLibrary.length === 0 ? (
              <div className="col-span-full py-6 text-center text-xs text-slate-400 italic">
                No matching foods found. Try another search or create a custom food.
              </div>
            ) : (
              foodLibrary.map((food) => (
                <div
                  key={food.id}
                  className="p-3 rounded-lg border border-slate-200 hover:border-teal-300 bg-slate-50/40 flex items-center justify-between gap-2 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-xs text-slate-800 truncate">{food.name}</span>
                      {!food.isVerified && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 font-medium">
                          Custom
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {food.calories} kcal • {food.protein}P / {food.carbohydrates}C / {food.fat}F
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">
                      Per {food.servingUnit} {food.source ? `• ${food.source}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs flex-shrink-0"
                    onClick={() => handleSelectFood(food)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* D. Daily Food Diary */}
        {loading ? (
          <div className="py-12 flex justify-center">
            <LoadingSpinner text="Loading daily food diary..." />
          </div>
        ) : (
          <div className="space-y-4">
            {visibleMealGroups.map((cat) => {
              const keys = cat.includeKeys || [cat.key];
              const items = keys.flatMap((k) => summaryData?.mealBreakdown?.[k]?.items || []);
              const groupCalories = roundNutrient(items.reduce((s, i) => s + i.calories, 0), 1);
              const groupProtein = roundNutrient(items.reduce((s, i) => s + i.protein, 0), 1);

              return (
                <Card key={cat.key} className="overflow-hidden border-slate-200">
                  <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">{cat.label}</span>
                      <span className="text-xs text-slate-400 ml-2">({cat.timeHint})</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right text-xs">
                        <span className="font-bold text-slate-800">{groupCalories} kcal</span>
                        <span className="text-slate-400 ml-2">({groupProtein}g protein)</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs px-2.5"
                        onClick={() => {
                          setEditingEntryId(null);
                          setLogForm((prev) => ({ ...prev, mealCategory: cat.key }));
                          setShowLogModal(true);
                        }}
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" /> Add
                      </Button>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {items.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-400 italic">
                        No food logged for {cat.label.toLowerCase()}
                      </div>
                    ) : (
                      items.map((item) => (
                        <div key={item.id} className="px-4 py-3 flex items-center justify-between text-sm hover:bg-slate-50/50 transition">
                          <div>
                            <p className="font-semibold text-slate-800">{item.foodName}</p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {item.quantity} × {item.servingUnit}
                              {item.notes ? ` • ${item.notes}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="text-right text-xs mr-2">
                              <span className="font-bold text-slate-800">{item.calories} kcal</span>
                              <span className="text-slate-400 block">
                                {item.protein}P / {item.carbohydrates}C / {item.fat}F / {item.fiber}Fi
                              </span>
                            </div>
                            <button
                              onClick={() => handleRepeatMeal(item)}
                              className="p-1.5 text-slate-400 hover:text-teal-600 rounded transition"
                              title="Repeat meal"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1.5 text-slate-400 hover:text-blue-600 rounded transition"
                              title="Edit entry"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteEntry(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* E. Weekly History & Charts */}
        <NutritionCharts
          history={summaryData?.history || []}
          weeklySummary={summaryData?.weeklySummary || null}
        />

        {/* Add / Edit Meal Modal */}
        <Modal
          isOpen={showLogModal}
          onClose={() => {
            setShowLogModal(false);
            setEditingEntryId(null);
          }}
          title={editingEntryId ? 'Edit Meal Entry' : 'Log Food & Nutrition'}
        >
          <form onSubmit={handleLogSubmit} className="space-y-4">
            {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Item</label>
              <input
                type="text"
                required
                placeholder="e.g. Yellow Dal, Roti, Boiled Egg..."
                value={logForm.foodName}
                onChange={(e) => setLogForm({ ...logForm, foodName: e.target.value, foodItemId: '' })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              {logForm.foodItemId && (
                <p className="text-[11px] text-teal-600 mt-1">
                  Linked to verified/saved food reference (nutrients recalculated on server).
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  required
                  value={logForm.quantity}
                  onChange={(e) => handleQuantityOrUnitChange(e.target.value, logForm.unitMode)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                <select
                  value={logForm.unitMode}
                  onChange={(e) => handleQuantityOrUnitChange(logForm.quantity, e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="serving">{selectedFoodObj?.servingUnit || logForm.servingUnit || 'serving'}</option>
                  {canUseGrams && <option value="g">grams (g)</option>}
                  {canUseMl && <option value="ml">millilitres (ml)</option>}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Type</label>
                <select
                  value={logForm.mealCategory}
                  onChange={(e) => setLogForm({ ...logForm, mealCategory: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="SNACKS">Snacks</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">kcal</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={Boolean(logForm.foodItemId)}
                  value={logForm.calories}
                  onChange={(e) => setLogForm({ ...logForm, calories: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Protein (g)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={Boolean(logForm.foodItemId)}
                  value={logForm.protein}
                  onChange={(e) => setLogForm({ ...logForm, protein: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Carbs (g)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={Boolean(logForm.foodItemId)}
                  value={logForm.carbohydrates}
                  onChange={(e) => setLogForm({ ...logForm, carbohydrates: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Fats (g)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={Boolean(logForm.foodItemId)}
                  value={logForm.fat}
                  onChange={(e) => setLogForm({ ...logForm, fat: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded bg-white disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Fibre (g)</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  disabled={Boolean(logForm.foodItemId)}
                  value={logForm.fiber}
                  onChange={(e) => setLogForm({ ...logForm, fiber: e.target.value })}
                  className="w-full mt-0.5 px-2 py-1 border border-slate-200 rounded bg-white disabled:bg-slate-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                <input
                  type="time"
                  value={logForm.time}
                  onChange={(e) => setLogForm({ ...logForm, time: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  maxLength={1000}
                  placeholder="e.g. Light dinner"
                  value={logForm.notes}
                  onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowLogModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingEntryId ? 'Update Meal' : 'Save Meal'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Custom Food Modal */}
        <Modal isOpen={showCustomFoodModal} onClose={() => setShowCustomFoodModal(false)} title="Create Custom Food Item">
          <form onSubmit={handleCustomFoodSubmit} className="space-y-3">
            {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name</label>
                <input
                  type="text"
                  required
                  value={customFoodForm.name}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={customFoodForm.category}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {NUTRITION_FOOD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Serving Unit Label</label>
                <input
                  type="text"
                  required
                  value={customFoodForm.servingUnit}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, servingUnit: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Serving Weight (g)</label>
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={customFoodForm.servingWeightGrams}
                  onChange={(e) => setCustomFoodForm({ ...customFoodForm, servingWeightGrams: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Calories</label>
                <input type="number" step="any" min="0" required value={customFoodForm.calories} onChange={(e) => setCustomFoodForm({ ...customFoodForm, calories: e.target.value })} className="w-full px-2 py-1.5 border border-slate-300 rounded" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Protein (g)</label>
                <input type="number" step="any" min="0" required value={customFoodForm.protein} onChange={(e) => setCustomFoodForm({ ...customFoodForm, protein: e.target.value })} className="w-full px-2 py-1.5 border border-slate-300 rounded" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Carbs (g)</label>
                <input type="number" step="any" min="0" required value={customFoodForm.carbohydrates} onChange={(e) => setCustomFoodForm({ ...customFoodForm, carbohydrates: e.target.value })} className="w-full px-2 py-1.5 border border-slate-300 rounded" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fats (g)</label>
                <input type="number" step="any" min="0" required value={customFoodForm.fat} onChange={(e) => setCustomFoodForm({ ...customFoodForm, fat: e.target.value })} className="w-full px-2 py-1.5 border border-slate-300 rounded" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fibre (g)</label>
                <input type="number" step="any" min="0" value={customFoodForm.fiber} onChange={(e) => setCustomFoodForm({ ...customFoodForm, fiber: e.target.value })} className="w-full px-2 py-1.5 border border-slate-300 rounded" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowCustomFoodModal(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save Custom Food'}</Button>
            </div>
          </form>
        </Modal>

        {/* Nutrition Goals Modal */}
        <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title="Configure Daily Nutrition Targets">
          <form onSubmit={handleGoalSubmit} className="space-y-4">
            {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daily Calories (kcal)</label>
                <input type="number" min="500" max="10000" required value={goalForm.calorieTarget} onChange={(e) => setGoalForm({ ...goalForm, calorieTarget: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daily Protein (g)</label>
                <input type="number" min="0" max="500" required value={goalForm.proteinTarget} onChange={(e) => setGoalForm({ ...goalForm, proteinTarget: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daily Carbs (g)</label>
                <input type="number" min="0" max="1000" required value={goalForm.carbTarget} onChange={(e) => setGoalForm({ ...goalForm, carbTarget: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Daily Fats (g)</label>
                <input type="number" min="0" max="500" required value={goalForm.fatTarget} onChange={(e) => setGoalForm({ ...goalForm, fatTarget: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Daily Fibre (g)</label>
                <input type="number" min="0" max="200" required value={goalForm.fiberTarget} onChange={(e) => setGoalForm({ ...goalForm, fiberTarget: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowGoalModal(false)}>Cancel</Button>
              <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save Goals'}</Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
