'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  Activity,
  Pill,
  Calendar,
  Target,
  FileText,
  BookMarked,
  Clock,
  Sparkles,
  ArrowRight,
  Plus,
  HeartPulse,
  Users,
  ShieldCheck,
  CheckCircle2,
  Droplets,
  Moon,
  Apple,
  Scale,
  FileSpreadsheet,
  AlertCircle,
  TrendingUp,
  Filter,
  Bell,
  RefreshCw,
  Compass,
} from 'lucide-react';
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
  Legend,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SeverityBadge, StatusBadge } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate, formatDateTime } from '@/lib/utils';

export default function AdvancedPersonalHealthDashboard() {
  const router = useRouter();

  // Overview data from /api/dashboard/overview
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  // Analytics data from /api/dashboard/analytics
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Quick Action Modals
  const [quickActionModal, setQuickActionModal] = useState(null); // 'measurement', 'water', 'symptom', etc.
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickError, setQuickError] = useState('');

  // Quick Forms
  const [measurementForm, setMeasurementForm] = useState({
    type: 'WEIGHT',
    value: '',
    unit: 'kg',
    systolic: '',
    diastolic: '',
    context: 'fasting',
    recordedAt: new Date().toISOString().slice(0, 16),
    notes: '',
  });

  const [waterAmount, setWaterAmount] = useState(250);

  // Fetch Dashboard Overview
  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard/overview');
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setOverview(data);
      }
    } catch (err) {
      console.error('Failed to load dashboard overview:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Dashboard Analytics
  const fetchAnalytics = async (range, fromDate = customFrom, toDate = customTo) => {
    try {
      setAnalyticsLoading(true);
      let url = `/api/dashboard/analytics?range=${range}`;
      if (range === 'custom' && fromDate && toDate) {
        url = `/api/dashboard/analytics?from=${fromDate}&to=${toDate}`;
      }
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to load dashboard analytics:', err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  useEffect(() => {
    if (timeRange !== 'custom') {
      fetchAnalytics(timeRange);
    }
  }, [timeRange]);

  // Quick submit for measurement
  const handleQuickMeasurement = async (e) => {
    e.preventDefault();
    setQuickSubmitting(true);
    setQuickError('');

    try {
      const payload = {
        type: measurementForm.type,
        unit: measurementForm.unit,
        recordedAt: new Date(measurementForm.recordedAt).toISOString(),
        notes: measurementForm.notes || null,
        value: measurementForm.type === 'BLOOD_PRESSURE' ? Number(measurementForm.systolic) : Number(measurementForm.value),
        systolic: measurementForm.type === 'BLOOD_PRESSURE' ? Number(measurementForm.systolic) : null,
        diastolic: measurementForm.type === 'BLOOD_PRESSURE' ? Number(measurementForm.diastolic) : null,
        context: ['BLOOD_GLUCOSE', 'BLOOD_PRESSURE', 'HEART_RATE'].includes(measurementForm.type) ? measurementForm.context : null,
      };

      const res = await fetch('/api/journey/measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record measurement');

      setQuickActionModal(null);
      fetchOverview();
      fetchAnalytics(timeRange);
    } catch (err) {
      setQuickError(err.message);
    } finally {
      setQuickSubmitting(false);
    }
  };

  // Quick submit for water
  const handleQuickWater = async (amount) => {
    try {
      setQuickSubmitting(true);
      const res = await fetch('/api/journey/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountMl: Number(amount),
          date: new Date().toISOString(),
          notes: 'Quick logged from dashboard',
        }),
      });
      if (res.ok) {
        setQuickActionModal(null);
        fetchOverview();
        fetchAnalytics(timeRange);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setQuickSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="py-24 flex justify-center">
          <LoadingSpinner text="Loading personal health dashboard..." />
        </div>
      </DashboardLayout>
    );
  }

  const user = overview?.user;
  const metrics = overview?.overview;
  const recentSymptoms = overview?.recentSymptoms || [];
  const activeMedicines = overview?.activeMedicines || [];
  const upcomingAppointments = overview?.upcomingAppointments || [];
  const activeGoals = overview?.activeGoals || [];

  const timeSeries = analytics?.timeSeries || [];

  // Current formatted date
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* A. Dashboard Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Welcome back, {user?.name || 'Patient'}
                </h1>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-teal-50 text-teal-800 border border-teal-200/60">
                  Private Vault
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5 font-medium">
                <Calendar className="w-3.5 h-3.5 text-teal-600" />
                {todayFormatted} • Personal Health Journey
              </p>
            </div>

            {/* Quick Action Pills & Notification */}
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/dashboard/notifications">
                <Button variant="outline" size="sm" className="relative">
                  <Bell className="w-4 h-4" />
                  {metrics?.unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full" />
                  )}
                </Button>
              </Link>
              <Link href="/dashboard/health-journey">
                <Button variant="outline" size="sm">
                  <Compass className="w-4 h-4 mr-1.5 text-teal-600" />
                  Journey Workspace
                </Button>
              </Link>
              <Link href="/dashboard/reports">
                <Button variant="outline" size="sm">
                  <FileSpreadsheet className="w-4 h-4 mr-1.5 text-blue-600" />
                  Reports
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* C. Quick Actions Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-teal-600" /> Quick Health Actions
            </span>
            <span className="text-[11px] text-slate-400">Click to record vital information</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
            {/* 1. Measurement */}
            <button
              onClick={() => setQuickActionModal('measurement')}
              className="p-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/50 transition flex flex-col items-center text-center group"
            >
              <Scale className="w-4 h-4 text-teal-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Log Vital</span>
            </button>

            {/* 2. Symptom */}
            <Link
              href="/dashboard/symptoms"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-rose-400 hover:bg-rose-50/50 transition flex flex-col items-center text-center group"
            >
              <Activity className="w-4 h-4 text-rose-500 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Symptom</span>
            </Link>

            {/* 3. Medicine */}
            <Link
              href="/dashboard/medicines"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition flex flex-col items-center text-center group"
            >
              <Pill className="w-4 h-4 text-blue-500 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Medicine</span>
            </Link>

            {/* 4. Food */}
            <Link
              href="/dashboard/nutrition"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 transition flex flex-col items-center text-center group"
            >
              <Apple className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Log Food</span>
            </Link>

            {/* 5. Water */}
            <button
              onClick={() => setQuickActionModal('water')}
              className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition flex flex-col items-center text-center group"
            >
              <Droplets className="w-4 h-4 text-blue-500 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">+Water</span>
            </button>

            {/* 6. Sleep */}
            <Link
              href="/dashboard/sleep"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-purple-400 hover:bg-purple-50/50 transition flex flex-col items-center text-center group"
            >
              <Moon className="w-4 h-4 text-purple-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Log Sleep</span>
            </Link>

            {/* 7. Appointment */}
            <Link
              href="/dashboard/appointments"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-cyan-400 hover:bg-cyan-50/50 transition flex flex-col items-center text-center group"
            >
              <Calendar className="w-4 h-4 text-cyan-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Visit</span>
            </Link>

            {/* 8. Journal */}
            <Link
              href="/dashboard/journal"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-pink-400 hover:bg-pink-50/50 transition flex flex-col items-center text-center group"
            >
              <BookMarked className="w-4 h-4 text-pink-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Journal</span>
            </Link>

            {/* 9. Document */}
            <Link
              href="/dashboard/documents"
              className="p-2.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 transition flex flex-col items-center text-center group"
            >
              <FileText className="w-4 h-4 text-amber-600 group-hover:scale-110 transition" />
              <span className="text-xs font-semibold text-slate-800 mt-1">Vault Doc</span>
            </Link>
          </div>
        </div>

        {/* B. Health Overview Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Latest Weight */}
          <Card className="p-4 border-slate-200/90 hover:border-teal-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Weight</span>
              <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
                <Scale className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              {metrics?.weight ? (
                <>
                  <div className="text-2xl font-bold text-slate-900">
                    {metrics.weight.value}{' '}
                    <span className="text-xs font-normal text-slate-500">{metrics.weight.unit}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Recorded {formatDate(metrics.weight.recordedAt)}
                    {overview?.measurementSummary?.byType?.WEIGHT?.previous && (
                      <span className="block text-slate-500">
                        Prev: {overview.measurementSummary.byType.WEIGHT.previous.value} {overview.measurementSummary.byType.WEIGHT.previous.unit}
                      </span>
                    )}
                  </p>
                </>
              ) : (
                <div>
                  <span className="text-sm text-slate-400 italic">No weight recorded</span>
                  <Link href="/dashboard/measurements" className="block text-xs text-teal-600 hover:underline mt-1 font-medium">
                    + Log weight
                  </Link>
                </div>
              )}
            </div>
          </Card>

          {/* 2. Latest Blood Pressure */}
          <Card className="p-4 border-slate-200/90 hover:border-rose-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Blood Pressure</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
                <HeartPulse className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              {metrics?.bloodPressure ? (
                <>
                  <div className="text-2xl font-bold text-slate-900">
                    {metrics.bloodPressure.systolic}/{metrics.bloodPressure.diastolic || '—'}{' '}
                    <span className="text-xs font-normal text-slate-500">{metrics.bloodPressure.unit}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Recorded {formatDate(metrics.bloodPressure.recordedAt)}
                    {overview?.measurementSummary?.byType?.BLOOD_PRESSURE?.previous && (
                      <span className="block text-slate-500">
                        Prev: {overview.measurementSummary.byType.BLOOD_PRESSURE.previous.systolic}/
                        {overview.measurementSummary.byType.BLOOD_PRESSURE.previous.diastolic} {overview.measurementSummary.byType.BLOOD_PRESSURE.previous.unit}
                      </span>
                    )}
                  </p>
                </>
              ) : (
                <div>
                  <span className="text-sm text-slate-400 italic">No BP recorded</span>
                  <Link href="/dashboard/measurements" className="block text-xs text-rose-600 hover:underline mt-1 font-medium">
                    + Log blood pressure
                  </Link>
                </div>
              )}
            </div>
          </Card>

          {/* 3. Daily Hydration */}
          <Card className="p-4 border-slate-200/90 hover:border-blue-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Water Intake</span>
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
                <Droplets className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900">
                {metrics?.water?.todayMl || 0}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {metrics?.water?.isDisabled ? 'ml' : `${metrics?.water?.goalMl || 2000} ml`}
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      Math.round(((metrics?.water?.todayMl || 0) / (metrics?.water?.goalMl || 2000)) * 100),
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </Card>

          {/* 4. Daily Calories & Protein */}
          <Card className="p-4 border-slate-200/90 hover:border-amber-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Nutrition Today</span>
              <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
                <Apple className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900">
                {metrics?.nutrition?.todayCalories || 0}{' '}
                <span className="text-xs font-normal text-slate-500">kcal</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                <strong>{metrics?.nutrition?.todayProtein || 0}g</strong> protein / {metrics?.nutrition?.goalProtein || 60}g target
              </p>
            </div>
          </Card>

          {/* 5. Last Sleep Duration */}
          <Card className="p-4 border-slate-200/90 hover:border-purple-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sleep Rest</span>
              <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
                <Moon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              {metrics?.sleep ? (
                <>
                  <div className="text-2xl font-bold text-slate-900">
                    {metrics.sleep.durationHours}{' '}
                    <span className="text-xs font-normal text-slate-500">hours</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 capitalize">
                    Quality: {metrics.sleep.quality.toLowerCase().replace('_', ' ')}
                  </p>
                </>
              ) : (
                <div>
                  <span className="text-sm text-slate-400 italic">No sleep recorded</span>
                  <Link href="/dashboard/sleep" className="block text-xs text-purple-600 hover:underline mt-1 font-medium">
                    + Log sleep
                  </Link>
                </div>
              )}
            </div>
          </Card>

          {/* 6. Active Symptoms */}
          <Card className="p-4 border-slate-200/90 hover:border-rose-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Symptoms</span>
              <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
                <Activity className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900">
                {metrics?.symptomsCount || 0}{' '}
                <span className="text-xs font-normal text-slate-500">active entries</span>
              </div>
              <Link href="/dashboard/symptoms" className="text-xs text-rose-600 hover:underline mt-1 block font-medium">
                View symptom log →
              </Link>
            </div>
          </Card>

          {/* 7. Active Medicines */}
          <Card className="p-4 border-slate-200/90 hover:border-blue-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Regimens</span>
              <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                <Pill className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900">
                {metrics?.activeMedicinesCount || 0}{' '}
                <span className="text-xs font-normal text-slate-500">medicines</span>
              </div>
              <Link href="/dashboard/medicines" className="text-xs text-indigo-600 hover:underline mt-1 block font-medium">
                Manage schedule & doses →
              </Link>
            </div>
          </Card>

          {/* 8. Active Wellness Goals */}
          <Card className="p-4 border-slate-200/90 hover:border-teal-200 transition">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Wellness Goals</span>
              <div className="p-2 rounded-lg bg-teal-50 text-teal-600">
                <Target className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900">
                {metrics?.activeGoalsCount || 0}{' '}
                <span className="text-xs font-normal text-slate-500">in progress</span>
              </div>
              <Link href="/dashboard/goals" className="text-xs text-teal-600 hover:underline mt-1 block font-medium">
                Track milestones →
              </Link>
            </div>
          </Card>
        </div>

        {/* D. Dashboard Analytics with Interactive Recharts */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">Vital Trends & Health Analytics</h2>
                <span className="text-xs text-slate-400 font-medium">Interactive Visualizations</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Observed measurements from your authenticated health records. Distinguishes missing values from zero.
              </p>
            </div>

            {/* Timeframe Presets & Custom Range */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
                {['7d', '30d', '90d'].map((r) => (
                  <button
                    key={r}
                    onClick={() => setTimeRange(r)}
                    className={`px-3 py-1 rounded-md transition ${
                      timeRange === r
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Last {r.replace('d', ' Days')}
                  </button>
                ))}
                <button
                  onClick={() => setTimeRange('custom')}
                  className={`px-3 py-1 rounded-md transition ${
                    timeRange === 'custom'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom
                </button>
              </div>

              {timeRange === 'custom' && (
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1 rounded-lg text-xs">
                  <input
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="bg-white border border-slate-200 rounded px-2 py-0.5 text-xs text-slate-700"
                  />
                  <span className="text-slate-400">to</span>
                  <input
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="bg-white border border-slate-200 rounded px-2 py-0.5 text-xs text-slate-700"
                  />
                  <button
                    onClick={() => {
                      if (customFrom && customTo) {
                        fetchAnalytics('custom', customFrom, customTo);
                      }
                    }}
                    disabled={!customFrom || !customTo}
                    className="px-2.5 py-1 bg-teal-600 text-white rounded text-xs font-medium hover:bg-teal-700 disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Recharts Grid */}
          {analyticsLoading ? (
            <div className="py-20 flex justify-center">
              <LoadingSpinner text="Generating vital trend graphs..." />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Chart 1: Weight & Blood Pressure History */}
              <div className="p-4 border border-slate-100 rounded-xl bg-slate-50/40">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center justify-between">
                  <span>Weight & Blood Pressure History</span>
                  <span className="text-[11px] text-teal-600 font-normal">Weight (kg) • BP Systolic</span>
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={['auto', 'auto']} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        name="Weight (kg)"
                        stroke="#0d9488"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                      <Line
                        type="monotone"
                        dataKey="systolic"
                        name="BP Systolic (mmHg)"
                        stroke="#f43f5e"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Daily Calories & Protein Intake */}
              <div className="p-4 border border-slate-100 rounded-xl bg-slate-50/40">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center justify-between">
                  <span>Daily Caloric Consumption</span>
                  <span className="text-[11px] text-amber-600 font-normal">Calories (kcal)</span>
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar dataKey="calories" name="Calories (kcal)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 3: Hydration & Sleep Duration */}
              <div className="p-4 border border-slate-100 rounded-xl bg-slate-50/40">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center justify-between">
                  <span>Water Intake & Sleep Hours</span>
                  <span className="text-[11px] text-blue-600 font-normal">Water (ml) • Sleep (hrs)</span>
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <YAxis yAxisId="left" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar yAxisId="left" dataKey="waterMl" name="Water (ml)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="sleepHours"
                        name="Sleep (hrs)"
                        stroke="#8b5cf6"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 4: Symptom Severity & Medication Adherence */}
              <div className="p-4 border border-slate-100 rounded-xl bg-slate-50/40">
                <h3 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center justify-between">
                  <span>Symptom Intensity (1-10 Scale)</span>
                  <span className="text-[11px] text-rose-600 font-normal">Max Daily Severity</span>
                </h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={timeSeries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="displayDate" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" domain={[0, 10]} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="stepAfter"
                        dataKey="maxSeverityScore"
                        name="Symptom Severity (1-10)"
                        stroke="#e11d48"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        connectNulls
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Diagnostic Disclaimer */}
          <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span>
              <strong>Clinical Guardrail:</strong> Charts reflect personal self-tracked entries. They illustrate observational trajectories and are not automated diagnoses.
            </span>
          </div>
        </div>

        {/* Recent Activity Feeds Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Symptoms */}
          <Card>
            <CardHeader className="py-4 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-rose-500" /> Recent Symptoms Logged
              </CardTitle>
              <Link href="/dashboard/symptoms" className="text-xs text-teal-600 font-semibold hover:underline">
                View all →
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recentSymptoms.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No active symptoms recorded.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentSymptoms.map((s) => (
                    <div key={s.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-800 text-sm">{s.name}</span>
                          <SeverityBadge severity={s.severity} />
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Onset {formatDate(s.onsetDate)}
                          {s.bodyLocation ? ` • ${s.bodyLocation}` : ''}
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                        {s.status || 'ACTIVE'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card>
            <CardHeader className="py-4 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-cyan-600" /> Upcoming Clinician Visits
              </CardTitle>
              <Link href="/dashboard/appointments" className="text-xs text-teal-600 font-semibold hover:underline">
                View all →
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingAppointments.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No scheduled appointments upcoming.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcomingAppointments.map((app) => (
                    <div key={app.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                      <div>
                        <p className="font-bold text-slate-800 text-sm">{app.doctorName}</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {app.reason} at {app.clinicOrHospital}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-slate-700 block">
                          {formatDate(app.appointmentDate)}
                        </span>
                        <span className="text-[11px] text-teal-600 font-medium">
                          {app.appointmentTime}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Medical Documents */}
          <Card className="lg:col-span-2">
            <CardHeader className="py-4 border-b border-slate-100 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" /> Recent Medical Documents & Vault
              </CardTitle>
              <Link href="/dashboard/documents" className="text-xs text-teal-600 font-semibold hover:underline">
                Open document vault →
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {(overview?.recentDocuments || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No medical documents uploaded yet.{' '}
                  <Link href="/dashboard/documents" className="text-teal-600 hover:underline">
                    Upload lab report or prescription
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {(overview?.recentDocuments || []).map((doc) => (
                    <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-teal-50 text-teal-700 rounded-lg">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{doc.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {doc.documentType} {doc.facilityName ? `• ${doc.facilityName}` : ''} • {formatDate(doc.createdAt)}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/api/journey/documents/${doc.id}/download`}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-semibold transition"
                      >
                        Download
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Action Modal: Measurement */}
        <Modal
          isOpen={quickActionModal === 'measurement'}
          onClose={() => setQuickActionModal(null)}
          title="Quick Record Health Measurement"
        >
          <form onSubmit={handleQuickMeasurement} className="space-y-4">
            {quickError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700">{quickError}</div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vital Type</label>
              <select
                value={measurementForm.type}
                onChange={(e) => {
                  const t = e.target.value;
                  const unit = t === 'WEIGHT' ? 'kg' : t === 'BLOOD_PRESSURE' ? 'mmHg' : t === 'BLOOD_GLUCOSE' ? 'mg/dL' : t === 'HEART_RATE' ? 'BPM' : 'units';
                  setMeasurementForm({ ...measurementForm, type: t, unit });
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="WEIGHT">Weight (kg)</option>
                <option value="BLOOD_PRESSURE">Blood Pressure (mmHg)</option>
                <option value="BLOOD_GLUCOSE">Blood Glucose (mg/dL)</option>
                <option value="HEART_RATE">Heart Rate (BPM)</option>
                <option value="BODY_TEMPERATURE">Body Temperature (°C)</option>
              </select>
            </div>

            {measurementForm.type === 'BLOOD_PRESSURE' ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Systolic</label>
                  <input
                    type="number"
                    required
                    placeholder="120"
                    value={measurementForm.systolic}
                    onChange={(e) => setMeasurementForm({ ...measurementForm, systolic: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Diastolic</label>
                  <input
                    type="number"
                    required
                    placeholder="80"
                    value={measurementForm.diastolic}
                    onChange={(e) => setMeasurementForm({ ...measurementForm, diastolic: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Value ({measurementForm.unit})</label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="e.g. 72.5"
                  value={measurementForm.value}
                  onChange={(e) => setMeasurementForm({ ...measurementForm, value: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
              <input
                type="text"
                placeholder="Optional notes..."
                value={measurementForm.notes}
                onChange={(e) => setMeasurementForm({ ...measurementForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setQuickActionModal(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={quickSubmitting}>
                {quickSubmitting ? 'Saving...' : 'Save Vital'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Quick Action Modal: Water */}
        <Modal
          isOpen={quickActionModal === 'water'}
          onClose={() => setQuickActionModal(null)}
          title="Quick Log Hydration"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-500">Select amount to log instantly:</p>
            <div className="grid grid-cols-2 gap-3">
              {[150, 250, 350, 500].map((amt) => (
                <Button
                  key={amt}
                  variant="outline"
                  onClick={() => handleQuickWater(amt)}
                  disabled={quickSubmitting}
                  className="py-3 flex flex-col items-center gap-1"
                >
                  <Droplets className="w-5 h-5 text-blue-500" />
                  <span className="font-bold">+{amt} ml</span>
                </Button>
              ))}
            </div>
          </div>
        </Modal>
      </div>
    </DashboardLayout>
  );
}
