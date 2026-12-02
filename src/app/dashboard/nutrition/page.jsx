'use client';

import React, { useState, useEffect } from 'react';
import {
  Apple,
  Utensils,
  Plus,
  Trash2,
  Calendar,
  Flame,
  Dumbbell,
  Wheat,
  Droplets,
  Settings,
  Search,
  CheckCircle,
  AlertCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Copy,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatDate } from '@/lib/utils';

const MEAL_CATEGORIES = [
  { key: 'BREAKFAST', label: 'Breakfast', timeHint: '7:00 AM - 10:00 AM' },
  { key: 'MORNING_SNACK', label: 'Morning Snack', timeHint: '10:30 AM - 12:00 PM' },
  { key: 'LUNCH', label: 'Lunch', timeHint: '12:30 PM - 2:30 PM' },
  { key: 'EVENING_SNACK', label: 'Evening Snack', timeHint: '4:30 PM - 6:30 PM' },
  { key: 'DINNER', label: 'Dinner', timeHint: '7:30 PM - 9:30 PM' },
  { key: 'OTHER', label: 'Other', timeHint: 'Anytime' },
];

export default function NutritionPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [summaryData, setSummaryData] = useState(null);
  const [foodLibrary, setFoodLibrary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [libraryLoading, setLibraryLoading] = useState(false);

  // Modals
  const [showLogModal, setShowLogModal] = useState(false);
  const [showCustomFoodModal, setShowCustomFoodModal] = useState(false);
  const [showGoalModal, setShowGoalModal] = useState(false);

  // Search & Filter in Food Library
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMealCategory, setSelectedMealCategory] = useState('BREAKFAST');

  // Meal Log Form
  const [logForm, setLogForm] = useState({
    foodItemId: '',
    foodName: '',
    quantity: 1,
    servingUnit: 'serving',
    mealCategory: 'BREAKFAST',
    calories: 0,
    protein: 0,
    carbohydrates: 0,
    fat: 0,
    fiber: 0,
    date: new Date().toISOString().slice(0, 16),
    notes: '',
  });

  // Custom Food Form
  const [customFoodForm, setCustomFoodForm] = useState({
    name: '',
    category: 'Grains',
    servingUnit: '1 serving (100g)',
    servingSize: 1,
    calories: '',
    protein: '',
    carbohydrates: '',
    fat: '',
    fiber: '',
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

  // Fetch daily summary
  const fetchSummary = async (date) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/journey/nutrition/summary?date=${date}`);
      const data = await res.json();
      if (res.ok) {
        setSummaryData(data);
        if (data.goal) {
          setGoalForm({
            calorieTarget: data.goal.calorieTarget || 2000,
            proteinTarget: data.goal.proteinTarget || 60,
            carbTarget: data.goal.carbTarget || 250,
            fatTarget: data.goal.fatTarget || 60,
            fiberTarget: data.goal.fiberTarget || 30,
            notes: data.goal.notes || '',
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch food library
  const fetchFoodLibrary = async () => {
    try {
      setLibraryLoading(true);
      const res = await fetch('/api/journey/foods');
      const data = await res.json();
      if (res.ok) {
        setFoodLibrary(data.foods || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary(selectedDate);
    fetchFoodLibrary();
  }, [selectedDate]);

  // Navigate date
  const changeDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  // Select food from library into log form
  const handleSelectFood = (food) => {
    const qty = Number(logForm.quantity) || 1;
    const baseServing = food.servingSize || 1;
    const ratio = qty / baseServing;
    setLogForm({
      ...logForm,
      foodItemId: food.id,
      foodName: food.name,
      servingUnit: food.servingUnit,
      calories: Math.round(food.calories * ratio),
      protein: Math.round(food.protein * ratio * 10) / 10,
      carbohydrates: Math.round(food.carbohydrates * ratio * 10) / 10,
      fat: Math.round(food.fat * ratio * 10) / 10,
      fiber: Math.round(food.fiber * ratio * 10) / 10,
    });
  };

  const handleQuantityChange = (newQty) => {
    const qty = parseFloat(newQty) || 1;
    const food = foodLibrary.find((f) => f.id === logForm.foodItemId);
    if (food) {
      const baseServing = food.servingSize || 1;
      const ratio = qty / baseServing;
      setLogForm((prev) => ({
        ...prev,
        quantity: qty,
        calories: Math.round(food.calories * ratio),
        protein: Math.round(food.protein * ratio * 10) / 10,
        carbohydrates: Math.round(food.carbohydrates * ratio * 10) / 10,
        fat: Math.round(food.fat * ratio * 10) / 10,
        fiber: Math.round(food.fiber * ratio * 10) / 10,
      }));
    } else {
      setLogForm((prev) => ({ ...prev, quantity: qty }));
    }
  };

  const handleRepeatMeal = async (item) => {
    try {
      const payload = {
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
      };
      const res = await fetch('/api/journey/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        fetchSummary(selectedDate);
      }
    } catch (err) {
      console.error('Failed to repeat meal:', err);
    }
  };

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        foodItemId: logForm.foodItemId || null,
        foodName: logForm.foodName.trim(),
        quantity: Number(logForm.quantity) || 1,
        servingUnit: logForm.servingUnit || 'serving',
        mealCategory: logForm.mealCategory,
        calories: Number(logForm.calories) || 0,
        protein: Number(logForm.protein) || 0,
        carbohydrates: Number(logForm.carbohydrates) || 0,
        fat: Number(logForm.fat) || 0,
        fiber: Number(logForm.fiber) || 0,
        date: new Date(`${selectedDate}T${logForm.date.slice(11) || '12:00'}`).toISOString(),
        notes: logForm.notes || null,
      };

      const res = await fetch('/api/journey/nutrition', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to log food entry');

      setShowLogModal(false);
      fetchSummary(selectedDate);
      setLogForm({
        foodItemId: '',
        foodName: '',
        quantity: 1,
        servingUnit: 'serving',
        mealCategory: 'BREAKFAST',
        calories: 0,
        protein: 0,
        carbohydrates: 0,
        fat: 0,
        fiber: 0,
        date: new Date().toISOString().slice(0, 16),
        notes: '',
      });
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
      const payload = {
        name: customFoodForm.name.trim(),
        category: customFoodForm.category,
        servingUnit: customFoodForm.servingUnit.trim(),
        servingSize: 1,
        calories: Number(customFoodForm.calories),
        protein: Number(customFoodForm.protein),
        carbohydrates: Number(customFoodForm.carbohydrates),
        fat: Number(customFoodForm.fat),
        fiber: Number(customFoodForm.fiber) || 0,
      };

      const res = await fetch('/api/journey/foods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add custom food');

      setShowCustomFoodModal(false);
      fetchFoodLibrary();
      setCustomFoodForm({
        name: '',
        category: 'Grains',
        servingUnit: '1 serving (100g)',
        servingSize: 1,
        calories: '',
        protein: '',
        carbohydrates: '',
        fat: '',
        fiber: '',
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = {
        calorieTarget: Number(goalForm.calorieTarget),
        proteinTarget: Number(goalForm.proteinTarget),
        carbTarget: Number(goalForm.carbTarget),
        fatTarget: Number(goalForm.fatTarget),
        fiberTarget: Number(goalForm.fiberTarget),
        notes: goalForm.notes || null,
      };

      const res = await fetch('/api/journey/nutrition/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update nutrition goal');

      setShowGoalModal(false);
      fetchSummary(selectedDate);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm('Are you sure you want to delete this meal log?')) return;
    try {
      const res = await fetch(`/api/journey/nutrition/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSummary(selectedDate);
      }
    } catch (err) {
      alert('Failed to delete meal record');
    }
  };

  const filteredLibrary = foodLibrary.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (f.category && f.category.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totals = summaryData?.totals || { calories: 0, protein: 0, carbohydrates: 0, fat: 0, fiber: 0 };
  const goal = summaryData?.goal || { calorieTarget: 2000, proteinTarget: 60, carbTarget: 250, fatTarget: 60, fiberTarget: 30 };
  const calPercent = Math.min(Math.round((totals.calories / (goal.calorieTarget || 2000)) * 100), 100);
  const proteinPercent = Math.min(Math.round((totals.protein / (goal.proteinTarget || 60)) * 100), 100);

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Nutrition Tracking</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-800">
              Macronutrient Log
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Track daily meal composition, calorie balance, and clinician-provided macronutrient targets.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => setShowGoalModal(true)}>
            <Settings className="w-4 h-4 mr-1.5" />
            Macro Targets
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowCustomFoodModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Custom Food
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setLogForm((prev) => ({ ...prev, mealCategory: 'BREAKFAST' }));
              setShowLogModal(true);
            }}
          >
            <Utensils className="w-4 h-4 mr-1.5" />
            Log Meal
          </Button>
        </div>
      </div>

      {/* Date Bar */}
      <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => changeDate(-1)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            title="Previous Day"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-sm font-semibold text-slate-900 border-none bg-transparent focus:ring-0 cursor-pointer"
            />
          </div>
          <button
            onClick={() => changeDate(1)}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
            title="Next Day"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
          className="text-xs text-teal-700 font-semibold"
        >
          Today
        </Button>
      </div>

      {/* Non-prescriptive notice */}
      <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
        <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
        <span>
          <strong>Nutritional Transparency:</strong> Nutritional values reflect common Indian culinary preparations and USDA reference benchmarks. Custom targets should be guided by your registered dietitian or clinical physician.
        </span>
      </div>

      {/* Daily Macro Progress Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Calories */}
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Calories</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900">{totals.calories} <span className="text-xs font-normal text-slate-400">/ {goal.calorieTarget} kcal</span></div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-amber-500 h-full rounded-full transition-all" style={{ width: `${calPercent}%` }} />
            </div>
          </div>
        </Card>

        {/* Protein */}
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Protein</span>
            <Dumbbell className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900">{totals.protein}g <span className="text-xs font-normal text-slate-400">/ {goal.proteinTarget}g</span></div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-teal-600 h-full rounded-full transition-all" style={{ width: `${proteinPercent}%` }} />
            </div>
          </div>
        </Card>

        {/* Carbohydrates */}
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Carbs</span>
            <Wheat className="w-4 h-4 text-blue-500" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900">{totals.carbohydrates}g <span className="text-xs font-normal text-slate-400">/ {goal.carbTarget}g</span></div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-blue-500 h-full rounded-full transition-all" style={{ width: `${Math.min(Math.round((totals.carbohydrates / (goal.carbTarget || 250)) * 100), 100)}%` }} />
            </div>
          </div>
        </Card>

        {/* Fat */}
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Fats</span>
            <Droplets className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900">{totals.fat}g <span className="text-xs font-normal text-slate-400">/ {goal.fatTarget}g</span></div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-rose-500 h-full rounded-full transition-all" style={{ width: `${Math.min(Math.round((totals.fat / (goal.fatTarget || 60)) * 100), 100)}%` }} />
            </div>
          </div>
        </Card>

        {/* Fiber */}
        <Card className="p-4 border-slate-200 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Fiber</span>
            <Sparkles className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900">{totals.fiber}g <span className="text-xs font-normal text-slate-400">/ {goal.fiberTarget}g</span></div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div className="bg-emerald-500 h-full rounded-full transition-all" style={{ width: `${Math.min(Math.round((totals.fiber / (goal.fiberTarget || 30)) * 100), 100)}%` }} />
            </div>
          </div>
        </Card>
      </div>

      {/* Meal Breakdown by Category */}
      <div className="space-y-4">
        {MEAL_CATEGORIES.map((cat) => {
          const mealInfo = summaryData?.mealBreakdown?.[cat.key] || { calories: 0, protein: 0, items: [] };
          return (
            <Card key={cat.key} className="overflow-hidden border-slate-200">
              <div className="p-4 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{cat.label}</span>
                    <span className="text-xs text-slate-400">({cat.timeHint})</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-800">{mealInfo.calories} kcal</span>
                    <span className="text-xs text-slate-400 ml-2">({mealInfo.protein}g protein)</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs px-2.5"
                    onClick={() => {
                      setLogForm((prev) => ({ ...prev, mealCategory: cat.key }));
                      setShowLogModal(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </Button>
                </div>
              </div>

              {/* Items in this meal */}
              <div className="divide-y divide-slate-100">
                {mealInfo.items.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-slate-400 italic">No food logged for {cat.label.toLowerCase()}</div>
                ) : (
                  mealInfo.items.map((item) => (
                    <div key={item.id} className="px-4 py-3 flex items-center justify-between text-sm hover:bg-slate-50/50 transition">
                      <div>
                        <p className="font-semibold text-slate-800">{item.foodName}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {item.quantity} × {item.servingUnit}
                          {item.notes ? ` • Note: ${item.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right text-xs mr-2">
                          <span className="font-bold text-slate-800">{item.calories} kcal</span>
                          <span className="text-slate-400 block">{item.protein}P / {item.carbohydrates}C / {item.fat}F</span>
                        </div>
                        <button
                          onClick={() => handleRepeatMeal(item)}
                          className="p-1.5 text-slate-400 hover:text-teal-600 rounded transition"
                          title="Repeat / copy this meal"
                        >
                          <Copy className="w-4 h-4" />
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

      {/* Log Meal Modal */}
      <Modal isOpen={showLogModal} onClose={() => setShowLogModal(false)} title="Log Food & Nutrition">
        <form onSubmit={handleLogSubmit} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Meal Period</label>
            <select
              value={logForm.mealCategory}
              onChange={(e) => setLogForm({ ...logForm, mealCategory: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {MEAL_CATEGORIES.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Library Search Quick Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select From Food Library (Indian Staples & Common Foods)
            </label>
            <div className="relative mb-2">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search food library (Roti, Dal, Paneer, Rice, Egg, Apple...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-slate-50/50 p-1">
              {filteredLibrary.length === 0 ? (
                <p className="p-2 text-xs text-slate-400">No matching food found. Enter custom details below.</p>
              ) : (
                filteredLibrary.slice(0, 8).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleSelectFood(f)}
                    className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-white rounded flex items-center justify-between"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">{f.name}</span>
                      <span className="text-slate-400 ml-1.5">({f.servingUnit})</span>
                    </div>
                    <span className="text-slate-500 font-medium">{f.calories} kcal • {f.protein}g P</span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Yellow Moong Dal"
                value={logForm.foodName}
                onChange={(e) => setLogForm({ ...logForm, foodName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
              <input
                type="number"
                step="0.5"
                min="0.1"
                required
                value={logForm.quantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          {/* Nutritional Breakdown Inputs */}
          <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Calories</label>
              <input
                type="number"
                step="any"
                required
                value={logForm.calories}
                onChange={(e) => setLogForm({ ...logForm, calories: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Protein (g)</label>
              <input
                type="number"
                step="any"
                required
                value={logForm.protein}
                onChange={(e) => setLogForm({ ...logForm, protein: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Carbs (g)</label>
              <input
                type="number"
                step="any"
                required
                value={logForm.carbohydrates}
                onChange={(e) => setLogForm({ ...logForm, carbohydrates: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fat (g)</label>
              <input
                type="number"
                step="any"
                required
                value={logForm.fat}
                onChange={(e) => setLogForm({ ...logForm, fat: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Notes</label>
            <input
              type="text"
              placeholder="e.g. Mild spices, feeling full and light..."
              value={logForm.notes}
              onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setShowLogModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Logging...' : 'Save Meal Entry'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Custom Food Item Modal */}
      <Modal isOpen={showCustomFoodModal} onClose={() => setShowCustomFoodModal(false)} title="Create Custom Food Item">
        <form onSubmit={handleCustomFoodSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Food Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Homemade Methi Thepla"
              value={customFoodForm.name}
              onChange={(e) => setCustomFoodForm({ ...customFoodForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={customFoodForm.category}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="Grains">Grains & Breads</option>
                <option value="Legumes">Lentils & Beans</option>
                <option value="Dairy">Dairy</option>
                <option value="Vegetables">Vegetables</option>
                <option value="Fruits">Fruits</option>
                <option value="Snacks">Snacks & Nuts</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Serving Unit</label>
              <input
                type="text"
                required
                placeholder="e.g. 1 piece (40g)"
                value={customFoodForm.servingUnit}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, servingUnit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Calories</label>
              <input
                type="number"
                step="any"
                required
                value={customFoodForm.calories}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, calories: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Protein (g)</label>
              <input
                type="number"
                step="any"
                required
                value={customFoodForm.protein}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, protein: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Carbs (g)</label>
              <input
                type="number"
                step="any"
                required
                value={customFoodForm.carbohydrates}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, carbohydrates: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fat (g)</label>
              <input
                type="number"
                step="any"
                required
                value={customFoodForm.fat}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, fat: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Fiber (g)</label>
              <input
                type="number"
                step="any"
                value={customFoodForm.fiber}
                onChange={(e) => setCustomFoodForm({ ...customFoodForm, fiber: e.target.value })}
                className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setShowCustomFoodModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Add to Food Library'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Nutrition Goals Modal */}
      <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title="Configure Daily Nutrition Targets">
        <form onSubmit={handleGoalSubmit} className="space-y-4">
          <p className="text-xs text-slate-500">
            Set daily targets according to your personal health plan or doctor's recommendations.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Calorie Target (kcal)</label>
              <input
                type="number"
                required
                value={goalForm.calorieTarget}
                onChange={(e) => setGoalForm({ ...goalForm, calorieTarget: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Protein Target (grams)</label>
              <input
                type="number"
                required
                value={goalForm.proteinTarget}
                onChange={(e) => setGoalForm({ ...goalForm, proteinTarget: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Carbs Target (grams)</label>
              <input
                type="number"
                required
                value={goalForm.carbTarget}
                onChange={(e) => setGoalForm({ ...goalForm, carbTarget: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fat Target (grams)</label>
              <input
                type="number"
                required
                value={goalForm.fatTarget}
                onChange={(e) => setGoalForm({ ...goalForm, fatTarget: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fiber Target (grams)</label>
            <input
              type="number"
              value={goalForm.fiberTarget}
              onChange={(e) => setGoalForm({ ...goalForm, fiberTarget: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setShowGoalModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Targets'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
    </DashboardLayout>
  );
}
