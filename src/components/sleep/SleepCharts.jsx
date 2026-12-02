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
  ReferenceLine,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { roundNutrient } from '@/lib/nutritionCalc';

export function SleepCharts({
  dailyTrends = [],
  qualityCounts = {},
  goalTargetMinutes = 480,
  summaryAnalytics = null,
}) {
  const goalHours = roundNutrient(goalTargetMinutes / 60, 1);
  const hasDurationData = dailyTrends.some((d) => d.hasData);

  const durationChartData = dailyTrends.map((d) => ({
    displayDate: d.displayDate,
    nightHours: d.hasData ? roundNutrient(d.nightSleepMinutes / 60, 1) : null,
    napHours: d.hasData ? roundNutrient(d.napMinutes / 60, 1) : null,
    totalHours: d.totalHours,
  }));

  const qualityChartData = [
    { label: 'Excellent', count: qualityCounts.EXCELLENT || 0 },
    { label: 'Good', count: qualityCounts.GOOD || 0 },
    { label: 'Fair', count: (qualityCounts.FAIR || 0) + (qualityCounts.AVERAGE || 0) },
    { label: 'Poor', count: qualityCounts.POOR || 0 },
    { label: 'Very Poor', count: qualityCounts.VERY_POOR || 0 },
  ];
  const hasQualityData = qualityChartData.some((q) => q.count > 0);

  return (
    <div className="space-y-4">
      {summaryAnalytics && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Best Sleep</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {summaryAnalytics.bestMinutes !== null
                ? `${roundNutrient(summaryAnalytics.bestMinutes / 60, 1)} hrs`
                : '—'}
            </div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Shortest Sleep</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {summaryAnalytics.shortestMinutes !== null
                ? `${roundNutrient(summaryAnalytics.shortestMinutes / 60, 1)} hrs`
                : '—'}
            </div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Avg Quality</span>
            <div className="text-xl font-bold text-slate-900 mt-1 capitalize">
              {summaryAnalytics.averageQualityLabel
                ? summaryAnalytics.averageQualityLabel.toLowerCase().replace('_', ' ')
                : '—'}
            </div>
          </Card>
          <Card className="p-4 border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 uppercase">Goals Met</span>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {summaryAnalytics.daysGoalMet}{' '}
              <span className="text-xs font-normal text-slate-400">
                / {summaryAnalytics.recordedDaysCount} days
              </span>
            </div>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Daily Sleep Duration (Night vs Nap) */}
        <Card className="border-slate-200">
          <CardHeader className="py-3.5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
              <span>Daily Sleep Duration</span>
              <span className="text-[11px] font-normal text-purple-600">Night Sleep vs Naps (hrs)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasDurationData ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                No sleep sessions recorded in this period.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={durationChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="nightHours" name="Night Sleep (hrs)" stackId="s" fill="#7c3aed" />
                    <Bar dataKey="napHours" name="Naps (hrs)" stackId="s" fill="#c4b5fd" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Sleep Goal Progress Trend */}
        <Card className="border-slate-200">
          <CardHeader className="py-3.5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
              <span>Sleep Goal Progress</span>
              <span className="text-[11px] font-normal text-teal-600">Target: {goalHours} hrs</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasDurationData ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                Record sleep sessions to compare against your {goalHours}h goal.
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={durationChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={[0, 'auto']} />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                    <ReferenceLine y={goalHours} stroke="#0d9488" strokeDasharray="4 4" label={{ value: `${goalHours}h Goal`, fontSize: 10, fill: '#0d9488' }} />
                    <Line type="monotone" dataKey="totalHours" name="Total Sleep (hrs)" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3. Sleep Quality Distribution */}
        <Card className="border-slate-200 lg:col-span-2">
          <CardHeader className="py-3.5 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
              <span>Sleep Quality Distribution</span>
              <span className="text-[11px] font-normal text-slate-500">Sessions by subjective quality</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {!hasQualityData ? (
              <div className="h-44 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
                No quality ratings recorded yet.
              </div>
            ) : (
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={qualityChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                    <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                    <Bar dataKey="count" name="Sessions" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
