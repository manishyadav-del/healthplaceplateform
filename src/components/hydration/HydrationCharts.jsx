'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';

export function HydrationCharts({ history = [], analytics = null, range = '7d', onRangeChange }) {
  const hasAny = history.some((d) => d.plainWaterMl > 0 || d.otherBeverageMl > 0);

  return (
    <Card className="border-slate-200">
      <CardHeader className="py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <CardTitle className="text-base font-bold text-slate-900">Hydration Trends & Goal Completion</CardTitle>
          {analytics && (
            <p className="text-xs text-slate-500 mt-0.5">
              Avg Plain Water: <strong>{analytics.averageDailyPlainWaterMl} ml/day</strong> • Goals Met:{' '}
              <strong>{analytics.daysGoalMet} / {analytics.daysCount} days</strong>
            </p>
          )}
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
          <button
            onClick={() => onRangeChange?.('7d')}
            className={`px-3 py-1 rounded-md transition ${
              range === '7d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Weekly (7d)
          </button>
          <button
            onClick={() => onRangeChange?.('30d')}
            className={`px-3 py-1 rounded-md transition ${
              range === '30d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Monthly (30d)
          </button>
        </div>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {!hasAny ? (
          <div className="h-56 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
            No hydration records in this {range === '30d' ? '30-day' : '7-day'} window.
          </div>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="plainWaterMl" name="Plain Water (ml)" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                <Bar dataKey="otherBeverageMl" name="Other Beverages (ml)" stackId="a" fill="#93c5fd" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
