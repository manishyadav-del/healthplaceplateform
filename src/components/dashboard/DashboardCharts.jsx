'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

const METRICS = [
  { id: 'weight', label: 'Weight (kg)', type: 'line', key: 'weight', color: '#124B35' },
  { id: 'bp', label: 'Blood Pressure (mmHg)', type: 'bp', color: '#1D7650' },
  { id: 'calories', label: 'Calories (kcal)', type: 'bar', key: 'calories', color: '#1D7650' },
  { id: 'water', label: 'Hydration (ml)', type: 'bar', key: 'waterMl', color: '#124B35' },
  { id: 'sleep', label: 'Sleep (hrs)', type: 'line', key: 'sleepHours', color: '#1D7650' },
];

function ChartEmpty({ label }) {
  return (
    <div className="h-60 flex items-center justify-center text-xs text-[#718078] bg-[#F7F9F7] rounded-xl border border-dashed border-[#E5ECE7]">
      No {label.toLowerCase()} records in this date range.
    </div>
  );
}

export function DashboardCharts({ timeSeries = [] }) {
  const [selectedMetric, setSelectedMetric] = useState('weight');
  const active = METRICS.find((m) => m.id === selectedMetric) || METRICS[0];

  const hasData =
    active.type === 'bp'
      ? timeSeries.some((d) => d.systolic !== null || d.diastolic !== null)
      : timeSeries.some((d) => d[active.key] !== null && d[active.key] > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {METRICS.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedMetric(m.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedMetric === m.id
                ? 'bg-[#124B35] text-white'
                : 'bg-[#F7F9F7] text-[#718078] hover:text-[#124B35] hover:bg-[#E8F5E9]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!hasData ? (
        <ChartEmpty label={active.label} />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {active.type === 'bar' ? (
              <BarChart data={timeSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" />
                <XAxis dataKey="displayDate" tick={{ fontSize: 11, fill: '#718078' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718078' }} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#E5ECE7', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey={active.key} name={active.label} fill={active.color} radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : active.type === 'bp' ? (
              <LineChart data={timeSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" />
                <XAxis dataKey="displayDate" tick={{ fontSize: 11, fill: '#718078' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718078' }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#E5ECE7', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey="systolic" name="Systolic" stroke="#124B35" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                <Line type="monotone" dataKey="diastolic" name="Diastolic" stroke="#E8A23A" strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            ) : (
              <LineChart data={timeSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5ECE7" />
                <XAxis dataKey="displayDate" tick={{ fontSize: 11, fill: '#718078' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718078' }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ backgroundColor: '#fff', borderColor: '#E5ECE7', borderRadius: '8px', fontSize: '12px' }} />
                <Line type="monotone" dataKey={active.key} name={active.label} stroke={active.color} strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
