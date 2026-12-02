'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

export function NutritionCharts({ history = [], weeklySummary = null }) {
  const hasAnyData = history.some((d) => d.calories > 0 || d.protein > 0);

  return (
    <div className="space-y-4">
      {weeklySummary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">7-Day Avg Calories</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {weeklySummary.averageDailyCalories} <span className="text-xs font-normal text-slate-400">kcal/day</span>
            </div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">7-Day Avg Protein</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {weeklySummary.averageDailyProtein} <span className="text-xs font-normal text-slate-400">g/day</span>
            </div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Meals Logged (7d)</span>
            <div className="text-xl font-bold text-slate-900 mt-1">{weeklySummary.totalMealsRecorded}</div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Active Days (7d)</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {weeklySummary.activeDaysCount} <span className="text-xs font-normal text-slate-400">/ 7 days</span>
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-slate-200">
          <CardHeader className="py-3.5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
              <span>Weekly Calorie Trend</span>
              <span className="text-[11px] font-normal text-amber-600">kcal / day</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasAnyData ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                No nutrition entries recorded in this 7-day window.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                    <Bar dataKey="calories" name="Calories (kcal)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="py-3.5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
              <span>Weekly Macronutrient Trends</span>
              <span className="text-[11px] font-normal text-teal-600">Protein • Carbs • Fats (g)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasAnyData ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                No macronutrient data recorded in this 7-day window.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line type="monotone" dataKey="protein" name="Protein (g)" stroke="#0d9488" strokeWidth={2.2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="carbohydrates" name="Carbs (g)" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="fat" name="Fats (g)" stroke="#e11d48" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
