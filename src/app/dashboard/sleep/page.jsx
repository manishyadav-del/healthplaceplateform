'use client';

import React, { useState, useEffect } from 'react';
import {
  Moon,
  Sun,
  Clock,
  Plus,
  Trash2,
  Calendar,
  Sparkles,
  AlertCircle,
  TrendingUp,
  Smile,
  Meh,
  Frown,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatDate } from '@/lib/utils';

const QUALITY_OPTIONS = [
  { value: 'EXCELLENT', label: 'Excellent', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { value: 'GOOD', label: 'Good', color: 'text-teal-700 bg-teal-50 border-teal-200' },
  { value: 'AVERAGE', label: 'Average', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'POOR', label: 'Poor', color: 'text-orange-700 bg-orange-50 border-orange-200' },
  { value: 'VERY_POOR', label: 'Very Poor', color: 'text-rose-700 bg-rose-50 border-rose-200' },
];

export default function SleepPage() {
  const [sleepData, setSleepData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('7d');
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Default times: Bedtime yesterday 11:00 PM, Wake up today 7:00 AM
  const getInitialTimes = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const today = new Date();
    return {
      bedDate: yesterday.toISOString().split('T')[0],
      bedTime: '23:00',
      wakeDate: today.toISOString().split('T')[0],
      wakeTime: '07:00',
    };
  };

  const [formTimes, setFormTimes] = useState(getInitialTimes());
  const [formDetails, setFormDetails] = useState({
    quality: 'GOOD',
    nightAwakenings: 0,
    isNap: false,
    notes: '',
  });

  const fetchSleep = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/journey/sleep?range=${range}`);
      const data = await res.json();
      if (res.ok) {
        setSleepData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSleep();
  }, [range]);

  // Calculate duration preview live
  const calculateDurationPreview = () => {
    try {
      const start = new Date(`${formTimes.bedDate}T${formTimes.bedTime}`);
      let end = new Date(`${formTimes.wakeDate}T${formTimes.wakeTime}`);
      let diffMs = end.getTime() - start.getTime();
      if (diffMs < 0) {
        end = new Date(end.getTime() + 24 * 60 * 60 * 1000);
        diffMs = end.getTime() - start.getTime();
      }
      const totalMinutes = Math.round(diffMs / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      return `${hours} hrs ${mins} mins (${(totalMinutes / 60).toFixed(1)} hrs)`;
    } catch {
      return '—';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const bedtime = new Date(`${formTimes.bedDate}T${formTimes.bedTime}`).toISOString();
      const wakeTime = new Date(`${formTimes.wakeDate}T${formTimes.wakeTime}`).toISOString();

      const payload = {
        bedtime,
        wakeTime,
        quality: formDetails.quality,
        nightAwakenings: Number(formDetails.nightAwakenings) || 0,
        isNap: formDetails.isNap,
        date: new Date(`${formTimes.wakeDate}T12:00:00`).toISOString(),
        notes: formDetails.notes || null,
      };

      const res = await fetch('/api/journey/sleep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save sleep log');

      setShowModal(false);
      fetchSleep();
      setFormTimes(getInitialTimes());
      setFormDetails({ quality: 'GOOD', nightAwakenings: 0, isNap: false, notes: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this sleep log?')) return;
    try {
      const res = await fetch(`/api/journey/sleep/${id}`, { method: 'DELETE' });
      if (res.ok) fetchSleep();
    } catch (err) {
      alert('Failed to delete sleep record');
    }
  };

  const records = sleepData?.records || [];
  const avgHours = sleepData?.averageHours || '0.0';

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sleep Monitoring</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
              Circadian Wellness
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Monitor nightly sleep cycles, sleep duration, restorative quality, and daytime rest.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-xs font-medium">
            <button
              onClick={() => setRange('7d')}
              className={`px-2.5 py-1 rounded-md transition ${range === '7d' ? 'bg-teal-600 text-white font-semibold' : 'text-slate-600'}`}
            >
              7 Days
            </button>
            <button
              onClick={() => setRange('30d')}
              className={`px-2.5 py-1 rounded-md transition ${range === '30d' ? 'bg-teal-600 text-white font-semibold' : 'text-slate-600'}`}
            >
              30 Days
            </button>
          </div>
          <Button size="sm" onClick={() => setShowModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Record Sleep
          </Button>
        </div>
      </div>

      {/* Snapshot Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Average Duration</span>
            <Moon className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{avgHours} <span className="text-sm font-normal text-slate-400">hours / night</span></div>
            <p className="text-xs text-slate-500 mt-1">
              Target for healthy adults: 7.0 - 9.0 hours
            </p>
          </div>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Logged Sessions</span>
            <Clock className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-3">
            <div className="text-3xl font-extrabold text-slate-900">{records.length} <span className="text-sm font-normal text-slate-400">records</span></div>
            <p className="text-xs text-slate-500 mt-1">
              In selected {range === '7d' ? '7-day' : '30-day'} timeframe
            </p>
          </div>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Restorative Quality</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              {sleepData?.qualityCounts?.EXCELLENT || 0} Excellent
            </span>
            <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
              {sleepData?.qualityCounts?.GOOD || 0} Good
            </span>
            <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
              {sleepData?.qualityCounts?.AVERAGE || 0} Avg
            </span>
          </div>
        </Card>
      </div>

      {/* Sleep History Table */}
      <Card>
        <CardHeader className="py-4 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-bold text-slate-900">Sleep Logs & Rest Periods</CardTitle>
          <span className="text-xs text-slate-500">{records.length} sessions logged</span>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner />
            </div>
          ) : records.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Moon}
                title="No sleep records logged"
                description="Record last night's bedtime and wake-up time to start observing circadian wellness patterns."
                actionLabel="Record Last Night's Sleep"
                onAction={() => setShowModal(true)}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Schedule</th>
                    <th className="px-6 py-3.5">Duration</th>
                    <th className="px-6 py-3.5">Rest Quality</th>
                    <th className="px-6 py-3.5">Awakenings</th>
                    <th className="px-6 py-3.5">Notes</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {records.map((item) => {
                    const qualityMeta = QUALITY_OPTIONS.find((q) => q.value === item.quality) || QUALITY_OPTIONS[1];
                    const bedStr = new Date(item.bedtime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    const wakeStr = new Date(item.wakeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    const hours = (item.durationMinutes / 60).toFixed(1);

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-6 py-4 font-semibold text-slate-900 text-xs">
                          {formatDate(item.date)}
                          {item.isNap && <span className="ml-2 text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Nap</span>}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          <span className="font-medium text-slate-800">{bedStr}</span> → <span className="font-medium text-slate-800">{wakeStr}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="font-bold text-slate-900">{hours} hrs</span>
                          <span className="text-xs text-slate-400 ml-1">({item.durationMinutes}m)</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${qualityMeta.color}`}>
                            {qualityMeta.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {item.nightAwakenings === 0 ? 'None' : `${item.nightAwakenings} times`}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500 max-w-xs truncate">
                          {item.notes || '—'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                            title="Delete log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Sleep Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Record Sleep Session">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{error}</div>}

          {/* Bedtime */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Moon className="w-4 h-4 text-purple-600" /> When did you go to bed?
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Bed Date</label>
                <input
                  type="date"
                  required
                  value={formTimes.bedDate}
                  onChange={(e) => setFormTimes({ ...formTimes, bedDate: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Bed Time</label>
                <input
                  type="time"
                  required
                  value={formTimes.bedTime}
                  onChange={(e) => setFormTimes({ ...formTimes, bedTime: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                />
              </div>
            </div>
          </div>

          {/* Wake Time */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Sun className="w-4 h-4 text-amber-500" /> When did you wake up?
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Wake Date</label>
                <input
                  type="date"
                  required
                  value={formTimes.wakeDate}
                  onChange={(e) => setFormTimes({ ...formTimes, wakeDate: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Wake Time</label>
                <input
                  type="time"
                  required
                  value={formTimes.wakeTime}
                  onChange={(e) => setFormTimes({ ...formTimes, wakeTime: e.target.value })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded text-xs bg-white"
                />
              </div>
            </div>
          </div>

          {/* Calculated Duration Banner */}
          <div className="p-2.5 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-800 flex items-center justify-between">
            <span className="font-semibold">Calculated Duration:</span>
            <span className="font-bold">{calculateDurationPreview()}</span>
          </div>

          {/* Quality & Awakenings */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rest Quality</label>
              <select
                value={formDetails.quality}
                onChange={(e) => setFormDetails({ ...formDetails, quality: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {QUALITY_OPTIONS.map((q) => (
                  <option key={q.value} value={q.value}>
                    {q.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Night Awakenings</label>
              <input
                type="number"
                min="0"
                max="20"
                value={formDetails.nightAwakenings}
                onChange={(e) => setFormDetails({ ...formDetails, nightAwakenings: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isNap"
              checked={formDetails.isNap}
              onChange={(e) => setFormDetails({ ...formDetails, isNap: e.target.checked })}
              className="rounded text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="isNap" className="text-xs text-slate-700 font-medium">
              This was a daytime nap
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Personal Observations</label>
            <textarea
              rows={2}
              placeholder="e.g. Diaphragmatic breathing before sleep, woke up clear-headed..."
              value={formDetails.notes}
              onChange={(e) => setFormDetails({ ...formDetails, notes: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Sleep Log'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
    </DashboardLayout>
  );
}
