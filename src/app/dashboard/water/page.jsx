'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Droplets,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Settings,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  GlassWater,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { HealthTrackingTabs } from '@/components/tracking/HealthTrackingTabs';
import { HydrationCharts } from '@/components/hydration/HydrationCharts';
import { BEVERAGE_TYPES } from '@/lib/hydrationCalc';
import { formatDate, formatDateTime } from '@/lib/utils';

const QUICK_AMOUNTS = [
  { ml: 100, label: '100 ml', hint: 'Small Cup' },
  { ml: 200, label: '200 ml', hint: 'Standard Glass' },
  { ml: 250, label: '250 ml', hint: 'Mug / Bottle' },
  { ml: 500, label: '500 ml', hint: 'Full Bottle' },
];

export default function WaterTrackingPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [range, setRange] = useState('7d');
  const [beverageFilter, setBeverageFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);

  const [waterData, setWaterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Quick-add loading tracking
  const [quickAddMl, setQuickAddMl] = useState(null);

  // Modals
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [intakeForm, setIntakeForm] = useState({
    amountMl: '',
    beverageType: 'WATER',
    dateTime: new Date().toISOString().slice(0, 16),
    notes: '',
  });

  const [goalForm, setGoalForm] = useState({
    dailyTargetMl: 2000,
    isDisabled: false,
    notes: '',
  });

  const userTimezone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';

  const fetchWaterData = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError('');
      const params = new URLSearchParams({
        date: selectedDate,
        range,
        page: String(page),
        limit: '10',
        timezone: userTimezone,
      });
      if (beverageFilter !== 'ALL') params.set('beverageType', beverageFilter);
      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);

      const res = await fetch(`/api/journey/water?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load hydration records');
      }
      setWaterData(data);
      if (data.goal) {
        setGoalForm({
          dailyTargetMl: data.goal.dailyTargetMl || 2000,
          isDisabled: Boolean(data.goal.isDisabled),
          notes: data.goal.notes || '',
        });
      }
    } catch (err) {
      setFetchError(err.message || 'Unable to retrieve hydration records');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, range, page, beverageFilter, startDate, endDate, userTimezone]);

  useEffect(() => {
    fetchWaterData();
  }, [fetchWaterData]);

  const changeDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  // Quick-add: only updates UI after API confirms success
  const handleQuickAdd = async (amountMl) => {
    try {
      setQuickAddMl(amountMl);
      setActionError('');
      setSuccessMsg('');
      const nowTime = new Date().toTimeString().slice(0, 8);
      const res = await fetch('/api/journey/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountMl: Number(amountMl),
          beverageType: 'WATER',
          consumedAt: new Date(`${selectedDate}T${nowTime}`).toISOString(),
          notes: `Quick-add ${amountMl} ml`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to record water intake');
      }
      setSuccessMsg(`Added +${amountMl} ml of plain water.`);
      await fetchWaterData();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setQuickAddMl(null);
    }
  };

  const openCustomModal = () => {
    setEditingId(null);
    setFormError('');
    setIntakeForm({
      amountMl: '',
      beverageType: 'WATER',
      dateTime: `${selectedDate}T${new Date().toTimeString().slice(0, 5)}`,
      notes: '',
    });
    setShowIntakeModal(true);
  };

  const openEditModal = (item) => {
    setEditingId(item.id);
    setFormError('');
    setIntakeForm({
      amountMl: String(item.amountMl),
      beverageType: item.beverageType || 'WATER',
      dateTime: new Date(item.date).toISOString().slice(0, 16),
      notes: item.notes || '',
    });
    setShowIntakeModal(true);
  };

  const handleIntakeSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setActionError('');
    setSuccessMsg('');

    const amt = Number(intakeForm.amountMl);
    if (!Number.isInteger(amt) || amt < 1 || amt > 5000) {
      setFormError('Quantity must be a whole number between 1 and 5000 ml.');
      return;
    }

    const parsedDate = new Date(intakeForm.dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError('Please provide a valid date and time.');
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = editingId ? `/api/journey/water/${editingId}` : '/api/journey/water';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountMl: amt,
          beverageType: intakeForm.beverageType,
          consumedAt: parsedDate.toISOString(),
          notes: intakeForm.notes ? intakeForm.notes.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save hydration entry');
      }

      setShowIntakeModal(false);
      setEditingId(null);
      setSuccessMsg(editingId ? 'Hydration record updated.' : 'Hydration record saved.');
      await fetchWaterData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      setSubmitting(true);
      const res = await fetch('/api/journey/water/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dailyTargetMl: Number(goalForm.dailyTargetMl),
          isDisabled: Boolean(goalForm.isDisabled),
          notes: goalForm.notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save hydration goal');
      }
      setShowGoalModal(false);
      setSuccessMsg('Hydration goal updated.');
      await fetchWaterData();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm('Delete this hydration log?')) return;
    try {
      setActionError('');
      const res = await fetch(`/api/journey/water/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to delete record');
      }
      setSuccessMsg('Hydration record deleted.');
      await fetchWaterData();
    } catch (err) {
      setActionError(err.message);
    }
  };

  const daily = waterData?.dailySummary || {
    plainWaterMl: 0,
    otherBeverageMl: 0,
    dailyTargetMl: 2000,
    isDisabled: false,
    remainingMl: 2000,
    progressPercentage: 0,
    recordsCount: 0,
  };
  const goal = waterData?.goal || { dailyTargetMl: 2000, isDisabled: false, effectiveFrom: null };
  const progressBarWidth = daily.isDisabled
    ? 0
    : Math.min(Math.round(daily.progressPercentage || 0), 100);
  const pagination = waterData?.pagination || { page: 1, totalPages: 0, total: 0 };
  const entries = waterData?.entries || [];

  return (
    <DashboardLayout>
      <HealthTrackingTabs />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Hydration Tracking</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                Plain Water & Fluids
              </span>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Track plain water separately from other beverages, set user-defined daily targets, and monitor weekly/monthly trends.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={() => { setFormError(''); setShowGoalModal(true); }}>
              <Settings className="w-4 h-4 mr-1.5" />
              Hydration Goal
            </Button>
            <Button size="sm" onClick={openCustomModal}>
              <Plus className="w-4 h-4 mr-1.5" />
              Custom Intake
            </Button>
          </div>
        </div>

        {/* Clinical / Fluid Restriction Notice */}
        <div className="p-3 bg-blue-50 border border-blue-200/80 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
          <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
          <span>
            Hydration targets are user-defined and for personal self-tracking only. Always follow your clinician’s advice if you have kidney, cardiac, or fluid-restriction guidelines.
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

        {(fetchError || actionError) && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between">
            <span>{fetchError || actionError}</span>
            <button onClick={fetchWaterData} className="text-rose-700 font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {/* Date Selector */}
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-sm">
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
          {goal.effectiveFrom && (
            <span className="text-xs text-slate-500">
              Goal effective from {formatDate(goal.effectiveFrom)}
            </span>
          )}
        </div>

        {/* A. Hydration Overview Cards + B. Quick-Add */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 border-slate-200 lg:col-span-2 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Plain Water Today
                </span>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900">{daily.plainWaterMl} ml</span>
                  {!daily.isDisabled && (
                    <span className="text-sm text-slate-500">/ {daily.dailyTargetMl} ml target</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Other beverages today: <strong>{daily.otherBeverageMl} ml</strong> • Records today:{' '}
                  <strong>{daily.recordsCount}</strong>
                </p>
              </div>

              {!daily.isDisabled ? (
                <div className="text-left sm:text-right">
                  <div className="text-2xl font-bold text-blue-600">
                    {daily.progressPercentage ?? 0}%
                  </div>
                  <p className="text-xs text-slate-500">
                    {daily.remainingMl > 0 ? `${daily.remainingMl} ml remaining` : 'Daily target reached'}
                  </p>
                </div>
              ) : (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                  Target Tracking Paused (Fluid Restriction)
                </span>
              )}
            </div>

            {!daily.isDisabled && (
              <div className="w-full bg-slate-100 h-3 rounded-full mt-4 overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressBarWidth}%` }}
                />
              </div>
            )}

            {/* Quick-Add Buttons */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-600 mb-3">Quick-Add Plain Water</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {QUICK_AMOUNTS.map((btn) => (
                  <button
                    key={btn.ml}
                    onClick={() => handleQuickAdd(btn.ml)}
                    disabled={quickAddMl !== null}
                    className="p-3 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 text-left transition disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-700 text-sm">
                        {quickAddMl === btn.ml ? 'Saving...' : `+${btn.label}`}
                      </span>
                      <GlassWater className="w-4 h-4 text-blue-500" />
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-0.5">{btn.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Daily Summary Breakdown Card */}
          <Card className="p-5 border-slate-200 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Today’s Fluid Breakdown</h3>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between p-2.5 rounded-lg bg-blue-50/70">
                  <span className="text-slate-600 font-medium">Plain Water</span>
                  <span className="font-bold text-blue-700">{daily.plainWaterMl} ml</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-600 font-medium">Other Beverages</span>
                  <span className="font-bold text-slate-800">{daily.otherBeverageMl} ml</span>
                </div>
                <div className="flex justify-between p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-600 font-medium">Combined Fluids</span>
                  <span className="font-bold text-slate-800">{daily.totalFluidMl} ml</span>
                </div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-4">
              Goal progress tracks plain water consumption separately from milk, juice, tea, or other fluids.
            </p>
          </Card>
        </div>

        {/* F. Hydration Analytics Charts (Weekly / Monthly) */}
        <HydrationCharts
          history={waterData?.history || []}
          analytics={waterData?.analytics || null}
          range={range}
          onRangeChange={setRange}
        />

        {/* D. Intake History with Filters & Pagination */}
        <Card>
          <CardHeader className="py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-slate-900">Hydration Intake History</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {entries.length} of {pagination.total} records
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={beverageFilter}
                onChange={(e) => {
                  setBeverageFilter(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs bg-white"
              >
                <option value="ALL">All Beverages</option>
                {BEVERAGE_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="border border-slate-200 rounded-lg px-2 py-1 text-xs"
                title="Start date"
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
                title="End date"
              />
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center">
                <LoadingSpinner />
              </div>
            ) : entries.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={Droplets}
                  title="No hydration records found"
                  description="Use the quick-add buttons or custom intake form to log your water or beverage intake."
                  actionLabel="Log Custom Intake"
                  onAction={openCustomModal}
                />
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-100">
                  {entries.map((item) => (
                    <div key={item.id} className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/60 transition">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                          <Droplets className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">+{item.amountMl} ml</span>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-blue-100/70 text-blue-700 capitalize">
                              {(item.beverageType || 'WATER').toLowerCase().replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {formatDateTime(item.date)}
                            {item.notes ? ` • ${item.notes}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(item)}
                          className="p-1.5 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-teal-50 transition"
                          title="Edit record"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteEntry(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                          title="Delete record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {pagination.totalPages > 1 && (
                  <div className="px-6 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span>
                      Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Custom / Edit Intake Modal */}
        <Modal
          isOpen={showIntakeModal}
          onClose={() => {
            setShowIntakeModal(false);
            setEditingId(null);
          }}
          title={editingId ? 'Edit Fluid Intake' : 'Log Custom Fluid Amount'}
        >
          <form onSubmit={handleIntakeSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{formError}</div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (ml)</label>
              <input
                type="number"
                min="1"
                max="5000"
                required
                placeholder="e.g. 350"
                value={intakeForm.amountMl}
                onChange={(e) => setIntakeForm({ ...intakeForm, amountMl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Beverage Type</label>
              <select
                value={intakeForm.beverageType}
                onChange={(e) => setIntakeForm({ ...intakeForm, beverageType: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {BEVERAGE_TYPES.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date & Time</label>
              <input
                type="datetime-local"
                required
                value={intakeForm.dateTime}
                onChange={(e) => setIntakeForm({ ...intakeForm, dateTime: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Optional Note</label>
              <input
                type="text"
                maxLength={500}
                placeholder="e.g. Morning hydration, herbal tea..."
                value={intakeForm.notes}
                onChange={(e) => setIntakeForm({ ...intakeForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowIntakeModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : editingId ? 'Update Intake' : 'Log Intake'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Goal Settings Modal */}
        <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title="Configure Daily Hydration Target">
          <form onSubmit={handleGoalSubmit} className="space-y-4">
            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">{formError}</div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Plain Water Target (ml)</label>
              <input
                type="number"
                min="100"
                max="10000"
                required
                value={goalForm.dailyTargetMl}
                onChange={(e) => setGoalForm({ ...goalForm, dailyTargetMl: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Goals are user-defined and should respect individual medical advice or fluid restrictions.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={goalForm.isDisabled}
                onChange={(e) => setGoalForm({ ...goalForm, isDisabled: e.target.checked })}
                className="rounded border-slate-300 text-teal-600"
              />
              Pause hydration target tracking (e.g. clinician-advised fluid restriction)
            </label>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes (Optional)</label>
              <textarea
                rows={2}
                maxLength={1000}
                value={goalForm.notes}
                onChange={(e) => setGoalForm({ ...goalForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setShowGoalModal(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Goal'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
