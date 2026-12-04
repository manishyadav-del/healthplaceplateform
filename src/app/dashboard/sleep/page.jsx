'use client';

import React, { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
  Moon,
  Plus,
  Trash2,
  Edit3,
  Settings,
  AlertCircle,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { HealthTrackingTabs } from '@/components/tracking/HealthTrackingTabs';

const SleepCharts = dynamic(
  () => import('@/components/sleep/SleepCharts').then((m) => m.SleepCharts),
  {
    ssr: false,
    loading: () => <div className="h-[260px] animate-pulse rounded-2xl bg-slate-100" />,
  }
);
import { calculateSleepDurationMinutes } from '@/lib/sleepCalc';
import { formatDate } from '@/lib/utils';

const QUALITY_OPTIONS = [
  { value: 'EXCELLENT', label: 'Excellent', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { value: 'GOOD', label: 'Good', color: 'text-teal-700 bg-teal-50 border-teal-200' },
  { value: 'FAIR', label: 'Fair', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'AVERAGE', label: 'Average', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  { value: 'POOR', label: 'Poor', color: 'text-orange-700 bg-orange-50 border-orange-200' },
  { value: 'VERY_POOR', label: 'Very Poor', color: 'text-rose-700 bg-rose-50 border-rose-200' },
];

export default function SleepPage() {
  const [sleepData, setSleepData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filters & Pagination
  const [range, setRange] = useState('7d');
  const [recordTypeFilter, setRecordTypeFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  // Modals
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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
    recordType: 'NIGHT_SLEEP',
    notes: '',
  });

  const [goalHoursInput, setGoalHoursInput] = useState('8');
  const [goalNotes, setGoalNotes] = useState('');

  const userTimezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';

  const fetchSleep = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError('');
      const params = new URLSearchParams({
        range,
        page: String(page),
        limit: '10',
        timezone: userTimezone,
      });
      if (recordTypeFilter !== 'ALL') params.set('recordType', recordTypeFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await fetch(`/api/journey/sleep?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load sleep records');
      setSleepData(data);
      if (data.goal) {
        setGoalHoursInput(String((data.goal.targetMinutes / 60).toFixed(1)));
        setGoalNotes(data.goal.notes || '');
      }
    } catch (err) {
      setFetchError(err.message || 'Unable to load sleep history');
    } finally {
      setLoading(false);
    }
  }, [range, page, recordTypeFilter, startDate, endDate, userTimezone]);

  useEffect(() => {
    fetchSleep();
  }, [fetchSleep]);

  const openAddModal = () => {
    setEditingId(null);
    setFormError('');
    setFormTimes(getInitialTimes());
    setFormDetails({
      quality: 'GOOD',
      nightAwakenings: 0,
      recordType: 'NIGHT_SLEEP',
      notes: '',
    });
    setShowModal(true);
  };

  const openEditModal = (r) => {
    setEditingId(r.id);
    setFormError('');
    const start = new Date(r.bedtime);
    const end = new Date(r.wakeTime);
    setFormTimes({
      bedDate: start.toISOString().split('T')[0],
      bedTime: start.toTimeString().slice(0, 5),
      wakeDate: end.toISOString().split('T')[0],
      wakeTime: end.toTimeString().slice(0, 5),
    });
    setFormDetails({
      quality: r.quality,
      nightAwakenings: r.nightAwakenings,
      recordType: r.isNap ? 'NAP' : 'NIGHT_SLEEP',
      notes: r.notes || '',
    });
    setShowModal(true);
  };

  const getDurationPreview = () => {
    try {
      const startIso = new Date(`${formTimes.bedDate}T${formTimes.bedTime}`).toISOString();
      const endIso = new Date(`${formTimes.wakeDate}T${formTimes.wakeTime}`).toISOString();
      const mins = calculateSleepDurationMinutes(startIso, endIso);
      const hrs = Math.floor(mins / 60);
      const rem = mins % 60;
      return { valid: true, label: `${hrs}h ${rem}m (${(mins / 60).toFixed(1)} hrs)` };
    } catch (err) {
      return { valid: false, label: err.message };
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    setSuccessMsg('');

    try {
      const sleepStart = new Date(`${formTimes.bedDate}T${formTimes.bedTime}`).toISOString();
      const sleepEnd = new Date(`${formTimes.wakeDate}T${formTimes.wakeTime}`).toISOString();

      // Client-side pre-check; server independently validates and computes duration
      calculateSleepDurationMinutes(sleepStart, sleepEnd);

      const endpoint = editingId ? `/api/journey/sleep/${editingId}` : '/api/journey/sleep';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sleepStart,
          sleepEnd,
          sleepQuality: formDetails.quality,
          awakenings: Number(formDetails.nightAwakenings) || 0,
          recordType: formDetails.recordType,
          date: new Date(`${formTimes.wakeDate}T12:00:00`).toISOString(),
          notes: formDetails.notes ? formDetails.notes.trim() : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save sleep session');

      setShowModal(false);
      setEditingId(null);
      setSuccessMsg(editingId ? 'Sleep session updated.' : 'Sleep session recorded.');
      await fetchSleep();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const hrs = Number(goalHoursInput);
    if (!Number.isFinite(hrs) || hrs < 1 || hrs > 24) {
      setFormError('Target sleep duration must be between 1 and 24 hours.');
      return;
    }
    try {
      setSubmitting(true);
      const res = await fetch('/api/journey/sleep/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetMinutes: Math.round(hrs * 60),
          notes: goalNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save sleep goal');
      setShowGoalModal(false);
      setSuccessMsg('Sleep goal updated.');
      await fetchSleep();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this sleep session?')) return;
    try {
      const res = await fetch(`/api/journey/sleep/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete sleep session');
      setSuccessMsg('Sleep record deleted.');
      await fetchSleep();
    } catch (err) {
      setFetchError(err.message);
    }
  };

  const records = sleepData?.records || [];
  const latestRecord = records[0] || null;
  const goal = sleepData?.goal || { targetMinutes: 480, effectiveFrom: null };
  const pagination = sleepData?.pagination || { page: 1, totalPages: 0, total: 0 };
  const preview = getDurationPreview();

  return (
    <DashboardLayout>
      <HealthTrackingTabs />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Sleep Tracking</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                Rest & Recovery
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Log sleep and wake-up timestamps, track naps separately, and monitor sleep duration against your personal goals.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => { setFormError(''); setShowGoalModal(true); }}>
              <Settings className="w-4 h-4 mr-1.5" />
              Sleep Goal
            </Button>
            <Button size="sm" onClick={openAddModal}>
              <Plus className="w-4 h-4 mr-1.5" />
              Log Sleep
            </Button>
          </div>
        </div>

        {/* Non-diagnostic Notice */}
        <div className="p-3 bg-blue-50 border border-blue-200/80 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
          <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <span>
            Sleep tracking records self-reported time in bed / rest duration and subjective quality. It is not a clinical sleep study or medical diagnosis.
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
            <button onClick={fetchSleep} className="text-rose-700 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* A. Sleep Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 border-slate-200">
            <span className="text-xs font-semibold text-slate-500 uppercase">Last Recorded Sleep</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {latestRecord ? `${(latestRecord.durationMinutes / 60).toFixed(1)} hrs` : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {latestRecord ? `${formatDate(latestRecord.wakeTime)} (${latestRecord.isNap ? 'Nap' : 'Night Sleep'})` : 'No sessions yet'}
            </p>
          </Card>

          <Card className="p-4 border-slate-200">
            <span className="text-xs font-semibold text-slate-500 uppercase">Last Sleep Quality</span>
            <div className="text-2xl font-bold text-slate-900 mt-1 capitalize">
              {latestRecord ? latestRecord.quality.toLowerCase().replace('_', ' ') : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {latestRecord ? `${latestRecord.nightAwakenings} awakenings` : 'Self-reported quality'}
            </p>
          </Card>

          <Card className="p-4 border-slate-200">
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Avg Duration ({range === '30d' ? '30d' : '7d'})
            </span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {sleepData?.totalLogs > 0 ? `${sleepData.averageHours} hrs` : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Across {sleepData?.summaryAnalytics?.recordedDaysCount || 0} recorded days
            </p>
          </Card>

          <Card className="p-4 border-slate-200">
            <span className="text-xs font-semibold text-slate-500 uppercase">Daily Sleep Goal</span>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {(goal.targetMinutes / 60).toFixed(1)} hrs
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {sleepData?.summaryAnalytics?.goalProgressAverage != null
                ? `${sleepData.summaryAnalytics.goalProgressAverage}% of goal avg`
                : 'Configure target'}
            </p>
          </Card>
        </div>

        {/* Range Switcher & E. Sleep Charts */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">Sleep Analytics & Trends</h2>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button
              onClick={() => setRange('7d')}
              className={`px-3 py-1 rounded-md transition ${
                range === '7d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly (7d)
            </button>
            <button
              onClick={() => setRange('30d')}
              className={`px-3 py-1 rounded-md transition ${
                range === '30d' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly (30d)
            </button>
          </div>
        </div>

        <SleepCharts
          dailyTrends={sleepData?.dailyTrends || []}
          qualityCounts={sleepData?.qualityCounts || {}}
          goalTargetMinutes={goal.targetMinutes}
          summaryAnalytics={sleepData?.summaryAnalytics || null}
        />

        {/* C. Sleep History Table */}
        <Card>
          <CardHeader className="py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">Sleep Sessions History</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {records.length} of {pagination.total} sessions
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={recordTypeFilter}
                onChange={(e) => {
                  setRecordTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs bg-white"
              >
                <option value="ALL">All Sessions</option>
                <option value="NIGHT_SLEEP">Night Sleep Only</option>
                <option value="NAP">Naps Only</option>
              </select>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs"
              />
            </div>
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
                  title="No sleep sessions recorded"
                  description="Log your sleep start and wake-up times to track sleep duration and quality patterns."
                  actionLabel="Log Sleep Session"
                  onAction={openAddModal}
                />
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                      <tr>
                        <th className="px-5 py-3">Date & Type</th>
                        <th className="px-5 py-3">Sleep Window</th>
                        <th className="px-5 py-3">Duration</th>
                        <th className="px-5 py-3">Quality</th>
                        <th className="px-5 py-3">Awakenings</th>
                        <th className="px-5 py-3">Notes</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {records.map((r) => {
                        const qMeta = QUALITY_OPTIONS.find((q) => q.value === r.quality) || QUALITY_OPTIONS[1];
                        const hrs = Math.floor(r.durationMinutes / 60);
                        const mins = r.durationMinutes % 60;
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/60 transition">
                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-slate-800 text-xs">{formatDate(r.wakeTime)}</div>
                              <span
                                className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  r.isNap ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'
                                }`}
                              >
                                {r.isNap ? 'Nap' : 'Night Sleep'}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs text-slate-500">
                              {new Date(r.bedtime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} →{' '}
                              {new Date(r.wakeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </td>
                            <td className="px-5 py-3.5 font-bold text-slate-900 text-xs">
                              {hrs}h {mins}m
                            </td>
                            <td className="px-5 py-3.5">
                              <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${qMeta.color}`}>
                                {qMeta.label}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs">{r.nightAwakenings}</td>
                            <td className="px-5 py-3.5 text-xs text-slate-500 max-w-[180px] truncate">
                              {r.notes || '—'}
                            </td>
                            <td className="px-5 py-3.5 text-right space-x-1">
                              <button
                                onClick={() => openEditModal(r)}
                                className="p-1.5 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-teal-50 transition"
                                title="Edit session"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(r.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                                title="Delete session"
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

                {pagination.totalPages > 1 && (
                  <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                        Previous
                      </Button>
                      <Button variant="outline" size="sm" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Add / Edit Sleep Modal */}
        <Modal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
            setEditingId(null);
          }}
          title={editingId ? 'Edit Sleep Session' : 'Record Sleep Session'}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{formError}</div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sleep Start Date</label>
                <input
                  type="date"
                  required
                  value={formTimes.bedDate}
                  onChange={(e) => setFormTimes({ ...formTimes, bedDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sleep Start Time</label>
                <input
                  type="time"
                  required
                  value={formTimes.bedTime}
                  onChange={(e) => setFormTimes({ ...formTimes, bedTime: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Wake-up Date</label>
                <input
                  type="date"
                  required
                  value={formTimes.wakeDate}
                  onChange={(e) => setFormTimes({ ...formTimes, wakeDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Wake-up Time</label>
                <input
                  type="time"
                  required
                  value={formTimes.wakeTime}
                  onChange={(e) => setFormTimes({ ...formTimes, wakeTime: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div
              className={`p-3 rounded-lg border text-xs font-medium ${
                preview.valid
                  ? 'bg-purple-50 border-purple-200 text-purple-900'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              Duration Preview: <strong>{preview.label}</strong>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Sleep Quality</label>
                <select
                  value={formDetails.quality}
                  onChange={(e) => setFormDetails({ ...formDetails, quality: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="EXCELLENT">Excellent</option>
                  <option value="GOOD">Good</option>
                  <option value="FAIR">Fair</option>
                  <option value="POOR">Poor</option>
                  <option value="VERY_POOR">Very Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Awakenings</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={formDetails.nightAwakenings}
                  onChange={(e) => setFormDetails({ ...formDetails, nightAwakenings: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Session Type</label>
                <select
                  value={formDetails.recordType}
                  onChange={(e) => setFormDetails({ ...formDetails, recordType: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="NIGHT_SLEEP">Night Sleep</option>
                  <option value="NAP">Daytime Nap</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
              <textarea
                rows={2}
                maxLength={1000}
                placeholder="e.g. Slept comfortably, woke briefly once..."
                value={formDetails.notes}
                onChange={(e) => setFormDetails({ ...formDetails, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !preview.valid}>
                {submitting ? 'Saving...' : editingId ? 'Update Session' : 'Save Sleep'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Sleep Goal Modal */}
        <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title="Configure Daily Sleep Goal">
          <form onSubmit={handleGoalSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{formError}</div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Sleep Duration (hours)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                max="24"
                required
                value={goalHoursInput}
                onChange={(e) => setGoalHoursInput(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              {goal.effectiveFrom && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Current goal effective from {formatDate(goal.effectiveFrom)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={goalNotes}
                onChange={(e) => setGoalNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowGoalModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Sleep Goal'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
