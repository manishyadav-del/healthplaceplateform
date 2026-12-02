'use client';

import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { formatDate } from '@/lib/utils';

function ChartEmpty({ label }) {
  return (
    <div className="h-52 flex items-center justify-center text-xs text-slate-400 italic bg-slate-50/50 rounded-lg border border-dashed border-slate-200">
      No {label} measurements recorded yet.
    </div>
  );
}

function prepareSeries(records, mapFn) {
  return [...records]
    .sort((a, b) => new Date(a.recordedAt) - new Date(b.recordedAt))
    .map((r) => ({
      dateLabel: formatDate(r.recordedAt),
      ...mapFn(r),
    }));
}

export function MeasurementCharts({ records = [] }) {
  const weightData = prepareSeries(
    records.filter((r) => r.type === 'WEIGHT'),
    (r) => ({ value: r.value, unit: r.unit })
  );

  const bpData = prepareSeries(
    records.filter((r) => r.type === 'BLOOD_PRESSURE'),
    (r) => ({
      systolic: r.systolic ?? r.value,
      diastolic: r.secondaryValue ?? r.diastolic,
    })
  );

  const hrData = prepareSeries(
    records.filter((r) => r.type === 'HEART_RATE'),
    (r) => ({ value: r.value, unit: r.unit })
  );

  const glucoseData = prepareSeries(
    records.filter((r) => r.type === 'BLOOD_GLUCOSE'),
    (r) => ({ value: r.value, unit: r.unit })
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* 1. Weight History */}
      <Card className="border-slate-200">
        <CardHeader className="py-3.5 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
            <span>Weight History</span>
            <span className="text-[11px] font-normal text-teal-600">
              {weightData[0]?.unit || 'kg'}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {weightData.length === 0 ? (
            <ChartEmpty label="weight" />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="value" name="Weight" stroke="#0d9488" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Blood Pressure History */}
      <Card className="border-slate-200">
        <CardHeader className="py-3.5 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
            <span>Blood Pressure History</span>
            <span className="text-[11px] font-normal text-rose-600">mmHg (Systolic / Diastolic)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {bpData.length === 0 ? (
            <ChartEmpty label="blood pressure" />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bpData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="systolic" name="Systolic" stroke="#e11d48" strokeWidth={2.2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="diastolic" name="Diastolic" stroke="#0284c7" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Heart Rate History */}
      <Card className="border-slate-200">
        <CardHeader className="py-3.5 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
            <span>Heart Rate History</span>
            <span className="text-[11px] font-normal text-red-600">BPM</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {hrData.length === 0 ? (
            <ChartEmpty label="heart rate" />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hrData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="value" name="Heart Rate (BPM)" stroke="#dc2626" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Blood Glucose History */}
      <Card className="border-slate-200">
        <CardHeader className="py-3.5 border-b border-slate-100">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center justify-between">
            <span>Blood Glucose History</span>
            <span className="text-[11px] font-normal text-amber-600">
              {glucoseData[0]?.unit || 'mg/dL'}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {glucoseData.length === 0 ? (
            <ChartEmpty label="blood glucose" />
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={glucoseData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '8px' }} />
                  <Line type="monotone" dataKey="value" name="Blood Glucose" stroke="#d97706" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
