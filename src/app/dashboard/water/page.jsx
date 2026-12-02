'use client';

import React, { useState, useEffect } from 'react';
import {
  Droplets,
  Plus,
  Trash2,
  Calendar,
  Settings,
  CheckCircle,
  AlertCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { formatTime } from '@/lib/utils';

const QUICK_AMOUNTS = [
  { ml: 100, label: '100 ml', hint: 'Small Cup' },
  { ml: 200, label: '200 ml', hint: 'Standard Glass' },
  { ml: 250, label: '250 ml', hint: 'Mug / Bottle' },
  { ml: 500, label: '500 ml', hint: 'Full Bottle' },
];

export default function WaterTrackingPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [waterData, setWaterData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customBeverage, setCustomBeverage] = useState('WATER');
  const [customNotes, setCustomNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Goal Form State
  const [goalForm, setGoalForm] = useState({
    dailyTargetMl: 2000,
    isDisabled: false,
    notes: '',
  });

  const fetchWaterData = async (date) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/journey/water?date=${date}`);
      const data = await res.json();
      if (res.ok) {
        setWaterData(data);
        if (data.goal) {
          setGoalForm({
            dailyTargetMl: data.goal.dailyTargetMl || 2000,
            isDisabled: Boolean(data.goal.isDisabled),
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

  useEffect(() => {
    fetchWaterData(selectedDate);
  }, [selectedDate]);

  const changeDate = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const logWater = async (amountMl, notes = '', beverageType = 'WATER') => {
    try {
      setSubmitting(true);
      const res = await fetch('/api/journey/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountMl: Number(amountMl),
          beverageType,
          date: new Date(`${selectedDate}T${new Date().toTimeString().slice(0, 8)}`).toISOString(),
          notes: notes || null,
        }),
      });
      if (res.ok) {
        fetchWaterData(selectedDate);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    if (!customAmount || isNaN(customAmount)) return;
    await logWater(customAmount, customNotes, customBeverage);
    setShowCustomModal(false);
    setCustomAmount('');
    setCustomNotes('');
    setCustomBeverage('WATER');
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await fetch('/api/journey/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SET_GOAL',
          dailyTargetMl: Number(goalForm.dailyTargetMl),
          isDisabled: goalForm.isDisabled,
          notes: goalForm.notes || null,
        }),
      });
      if (res.ok) {
        setShowGoalModal(false);
        fetchWaterData(selectedDate);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm('Delete this water intake log?')) return;
    try {
      const res = await fetch(`/api/journey/water/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchWaterData(selectedDate);
      }
    } catch (err) {
      alert('Failed to delete water log');
    }
  };

  const todayTotal = waterData?.todayTotal || 0;
  const goalTarget = waterData?.goal?.dailyTargetMl || 2000;
  const isGoalDisabled = waterData?.goal?.isDisabled;
  const percent = isGoalDisabled ? 0 : Math.min(Math.round((todayTotal / goalTarget) * 100), 100);

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Water Intake Tracking</h1>
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
              Hydration Log
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Log your fluid consumption, review daily progress, and accommodate personal or clinical fluid guidelines.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => setShowGoalModal(true)}>
            <Settings className="w-4 h-4 mr-1.5" />
            Hydration Target
          </Button>
          <Button size="sm" onClick={() => setShowCustomModal(true)}>
            <Plus className="w-4 h-4 mr-1.5" />
            Custom Amount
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

      {/* Clinical Disclaimer */}
      <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-blue-900">
        <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
        <span>
          <strong>Hydration Note:</strong> Fluid requirements vary based on body mass, climate, physical exertion, and clinical conditions (such as renal or cardiac fluid restrictions). Consult your clinician regarding optimal daily fluid volume.
        </span>
      </div>

      {/* Progress & Quick Log Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Progress Gauge Card */}
        <Card className="p-6 border-slate-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Daily Hydration</span>
              <Droplets className="w-5 h-5 text-blue-500" />
            </div>
            <div className="mt-4">
              <div className="text-4xl font-extrabold text-slate-900 tracking-tight">
                {todayTotal}{' '}
                <span className="text-base font-normal text-slate-500">
                  {isGoalDisabled ? 'ml consumed' : `/ ${goalTarget} ml`}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {isGoalDisabled
                  ? 'Fluid target is currently disabled'
                  : `${percent}% of daily goal achieved (${Math.max(goalTarget - todayTotal, 0)} ml remaining)`}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-blue-400 to-teal-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            {waterData?.goal?.notes && (
              <p className="text-[11px] text-slate-400 mt-3 italic">
                Prescription note: {waterData.goal.notes}
              </p>
            )}
          </div>
        </Card>

        {/* Quick Add Buttons */}
        <Card className="p-6 border-slate-200 lg:col-span-2">
          <CardTitle className="text-base font-bold text-slate-900 mb-1">One-Click Quick Log</CardTitle>
          <p className="text-xs text-slate-500 mb-4">Click to instantly log a glass or bottle of water.</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {QUICK_AMOUNTS.map((item) => (
              <button
                key={item.ml}
                disabled={submitting}
                onClick={() => logWater(item.ml, item.hint)}
                className="p-4 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition flex flex-col items-center justify-center text-center group disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition">
                  <Droplets className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-slate-900 mt-2.5">+{item.label}</span>
                <span className="text-[11px] text-slate-400 mt-0.5">{item.hint}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* History & Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Logged Entries */}
        <Card className="lg:col-span-2">
          <CardHeader className="py-4 border-b border-slate-100 flex flex-row items-center justify-between">
            <CardTitle className="text-base font-bold text-slate-900">Today's Intake Log</CardTitle>
            <span className="text-xs text-slate-400">{waterData?.todayEntries?.length || 0} entries</span>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center">
                <LoadingSpinner />
              </div>
            ) : !waterData?.todayEntries || waterData.todayEntries.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  icon={Droplets}
                  title="No water logged today"
                  description="Stay hydrated! Click any of the quick-add buttons above to log your water intake."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {waterData.todayEntries.map((item) => (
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
                          {item.notes ? `${item.notes} • ` : ''}
                          {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteEntry(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 7-Day Trend Card */}
        <Card className="p-5 border-slate-200">
          <CardTitle className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-teal-600" /> Past 7 Days Trend
          </CardTitle>
          <div className="space-y-3">
            {waterData?.history?.map((d) => {
              const barPercent = Math.min(Math.round((d.totalMl / (goalTarget || 2000)) * 100), 100);
              return (
                <div key={d.date} className="text-xs">
                  <div className="flex justify-between font-medium text-slate-600 mb-1">
                    <span>{d.displayDate}</span>
                    <span className="font-semibold text-slate-800">{d.totalMl} ml</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-400 h-full rounded-full"
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Custom Amount Modal */}
      <Modal isOpen={showCustomModal} onClose={() => setShowCustomModal(false)} title="Log Custom Fluid Amount">
        <form onSubmit={handleCustomSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (ml)</label>
            <input
              type="number"
              min="1"
              max="5000"
              required
              placeholder="e.g. 350"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Beverage Type</label>
            <select
              value={customBeverage}
              onChange={(e) => setCustomBeverage(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="WATER">Pure Water</option>
              <option value="HERBAL_TEA">Herbal Tea / Infusion</option>
              <option value="LEMON_WATER">Lemon / Electrolyte Water</option>
              <option value="GREEN_TEA">Green Tea</option>
              <option value="COCONUT_WATER">Coconut Water</option>
              <option value="OTHER">Other Fluid</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Optional Note</label>
            <input
              type="text"
              placeholder="e.g. Infused lemon water, herbal tea..."
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="outline" onClick={() => setShowCustomModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Logging...' : 'Log Intake'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Goal Settings Modal */}
      <Modal isOpen={showGoalModal} onClose={() => setShowGoalModal(false)} title="Configure Daily Hydration Target">
        <form onSubmit={handleGoalSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Target (ml)</label>
            <input
              type="number"
              min="500"
              max="10000"
              required
              value={goalForm.dailyTargetMl}
              onChange={(e) => setGoalForm({ ...goalForm, dailyTargetMl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <p className="text-[11px] text-slate-400 mt-1">Typical adult guideline is 2000-2500 ml daily unless restricted.</p>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="disableGoal"
              checked={goalForm.isDisabled}
              onChange={(e) => setGoalForm({ ...goalForm, isDisabled: e.target.checked })}
              className="rounded text-teal-600 focus:ring-teal-500"
            />
            <label htmlFor="disableGoal" className="text-xs text-slate-700 font-medium">
              Disable daily target (fluid tracking only)
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Clinician Notes or Fluid Restrictions</label>
            <textarea
              rows={2}
              placeholder="e.g. Physician ordered 1500ml maximum fluid limit due to cardiac condition..."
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
              {submitting ? 'Saving...' : 'Save Target'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
    </DashboardLayout>
  );
}
