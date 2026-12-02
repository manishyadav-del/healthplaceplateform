'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';
import {
  Scale,
  HeartPulse,
  Activity,
  Apple,
  Droplets,
  Moon,
  Calendar,
  Compass,
  Plus,
  BookMarked,
  FileText,
  TrendingUp,
  TrendingDown,
  Clock,
  ArrowRight,
} from 'lucide-react';

const QUICK_ACTIONS = [
  { label: 'Add measurement', href: '/dashboard/measurements', icon: Scale },
  { label: 'Log food', href: '/dashboard/nutrition', icon: Apple },
  { label: 'Add water', href: '/dashboard/hydration', icon: Droplets },
  { label: 'Record sleep', href: '/dashboard/sleep', icon: Moon },
  { label: 'Add symptom', href: '/dashboard/symptoms', icon: Activity },
  { label: 'Write journal entry', href: '/dashboard/journal', icon: BookMarked },
  { label: 'Upload document', href: '/dashboard/documents', icon: FileText },
  { label: 'Book appointment', href: '/dashboard/appointments', icon: Calendar },
];

function formatShortDate(d) {
  if (!d) return null;
  return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [timeSeries, setTimeSeries] = useState([]);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (selectedDays = days) => {
    setError('');
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const [ovRes, chRes] = await Promise.all([
        fetch(`/api/dashboard/overview?timezone=${encodeURIComponent(tz)}`, { cache: 'no-store' }),
        fetch(`/api/dashboard/charts?days=${selectedDays}&timezone=${encodeURIComponent(tz)}`, { cache: 'no-store' }),
      ]);
      if (!ovRes.ok) throw new Error('Unable to load dashboard overview');
      const ovJson = await ovRes.json();
      setOverview(ovJson);

      if (chRes.ok) {
        const chJson = await chRes.json();
        setTimeSeries(chJson.timeSeries || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    loadDashboard(days);
  }, [days, loadDashboard]);

  if (loading) {
    return (
      <DashboardLayout>
        <PageSkeleton />
      </DashboardLayout>
    );
  }

  if (error || !overview) {
    return (
      <DashboardLayout>
        <ErrorState message={error} onRetry={() => loadDashboard(days)} />
      </DashboardLayout>
    );
  }

  const m = overview.measurements || {};
  const weight = m.WEIGHT;
  const bp = m.BLOOD_PRESSURE;
  const hr = m.HEART_RATE;
  const nutrition = overview.nutrition || {};
  const hydration = overview.hydration || {};
  const sleep = overview.sleep || null;

  const todayFormatted = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const summaryCards = [
    {
      title: 'Latest Weight',
      href: '/dashboard/measurements',
      icon: Scale,
      value: weight?.latest ? `${weight.latest.value} ${weight.latest.unit || 'kg'}` : 'No record',
      date: formatShortDate(weight?.latest?.recordedAt),
      trend:
        weight?.latest && weight?.previous
          ? Number((weight.latest.value - weight.previous.value).toFixed(1))
          : null,
      unit: weight?.latest?.unit || 'kg',
    },
    {
      title: 'Blood Pressure',
      href: '/dashboard/measurements',
      icon: HeartPulse,
      value: bp?.latest ? `${bp.latest.systolic}/${bp.latest.diastolic} mmHg` : 'No record',
      date: formatShortDate(bp?.latest?.recordedAt),
      trend: null,
    },
    {
      title: 'Heart Rate',
      href: '/dashboard/measurements',
      icon: Activity,
      value: hr?.latest ? `${hr.latest.value} bpm` : 'No record',
      date: formatShortDate(hr?.latest?.recordedAt),
      trend:
        hr?.latest && hr?.previous
          ? Number((hr.latest.value - hr.previous.value).toFixed(0))
          : null,
      unit: 'bpm',
    },
    {
      title: 'Nutrition Today',
      href: '/dashboard/nutrition',
      icon: Apple,
      value: `${Math.round(nutrition.todayCalories || 0)} kcal`,
      date: nutrition.entriesCount > 0 ? `${nutrition.entriesCount} entries today` : 'No entries today',
    },
    {
      title: 'Hydration Today',
      href: '/dashboard/hydration',
      icon: Droplets,
      value: `${hydration.todayPlainWaterMl || 0} ml`,
      date: hydration.goalMl ? `Goal: ${hydration.goalMl} ml` : 'No goal set',
    },
    {
      title: 'Latest Sleep',
      href: '/dashboard/sleep',
      icon: Moon,
      value: sleep?.durationHours ? `${sleep.durationHours} hrs` : 'No record',
      date: sleep?.date ? formatShortDate(sleep.date) : null,
    },
  ];

  const activeGoals = overview.activeGoals || [];
  const upcomingAppointments = overview.upcomingAppointments || [];
  const recentActivity = overview.recentActivity || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <Card className="bg-white border-[#E5ECE7]">
          <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#1D7650] uppercase tracking-wider">
                {todayFormatted}
              </p>
              <h1 className="text-2xl md:text-3xl font-bold text-[#17251E] tracking-tight">
                Welcome back, {overview.user?.name || 'Member'}
              </h1>
              <p className="text-sm text-[#718078] max-w-2xl">
                {overview.journey?.overview ||
                  'Your personal health records are private by default. Track vitals, daily habits, and care milestones in one place.'}
              </p>
            </div>
            <Link href="/dashboard/health-journey" className="shrink-0">
              <Button>
                <Compass className="w-4 h-4" /> My Health Journey
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <section aria-label="Quick Actions" className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#718078]">
            Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {QUICK_ACTIONS.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.label}
                  href={qa.href}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-white border border-[#E5ECE7] hover:border-[#124B35] hover:bg-[#E8F5E9]/40 transition-colors text-center"
                >
                  <div className="p-2 rounded-lg bg-[#E8F5E9] text-[#124B35]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-medium text-[#17251E] leading-tight">
                    {qa.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 6 Health Summary Cards */}
        <section aria-label="Health Summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.title} href={card.href}>
                <Card hover className="h-full">
                  <CardContent className="p-5 flex items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-[#718078]">{card.title}</span>
                      <div className="text-xl font-bold text-[#17251E]">{card.value}</div>
                      <div className="flex items-center gap-2 text-xs text-[#718078]">
                        <span>{card.date || 'No date recorded'}</span>
                        {card.trend !== null && card.trend !== undefined && card.trend !== 0 && (
                          <span
                            className={`inline-flex items-center gap-0.5 font-semibold ${
                              card.trend > 0 ? 'text-[#E8A23A]' : 'text-[#1D7650]'
                            }`}
                          >
                            {card.trend > 0 ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : (
                              <TrendingDown className="w-3 h-3" />
                            )}
                            {card.trend > 0 ? `+${card.trend}` : card.trend} {card.unit}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-[#E8F5E9] text-[#124B35]">
                      <Icon className="w-5 h-5" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        {/* Health Trends Chart + Goals Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle>Health Trends</CardTitle>
                <CardDescription>Actual recorded measurements and daily wellness</CardDescription>
              </div>
              <div className="flex items-center gap-1.5">
                {[7, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      days === d
                        ? 'bg-[#124B35] text-white'
                        : 'bg-[#F7F9F7] text-[#718078] hover:bg-[#E8F5E9]'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <DashboardCharts timeSeries={timeSeries} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Goals Overview</CardTitle>
                <CardDescription>User-configured wellness targets</CardDescription>
              </div>
              <Link href="/dashboard/goals" className="text-xs font-semibold text-[#1D7650] hover:underline">
                Manage
              </Link>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeGoals.length === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <p className="text-xs text-[#718078]">No active goals configured yet.</p>
                  <Link href="/dashboard/goals">
                    <Button size="sm" variant="secondary">
                      <Plus className="w-3.5 h-3.5" /> Set a Goal
                    </Button>
                  </Link>
                </div>
              ) : (
                activeGoals.slice(0, 4).map((g) => (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#17251E] truncate pr-2">{g.title}</span>
                      <Badge variant={g.progress >= 100 ? 'success' : 'primary'}>
                        {g.progress >= 100 ? 'Completed' : 'In Progress'}
                      </Badge>
                    </div>
                    <ProgressBar value={g.progress || 0} max={100} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity + Upcoming Appointments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Latest entries across your health vault</CardDescription>
              </div>
              <Link href="/dashboard/timeline" className="text-xs font-semibold text-[#1D7650] hover:underline">
                Full Timeline
              </Link>
            </CardHeader>
            <CardContent>
              {recentActivity.length === 0 ? (
                <p className="text-xs text-[#718078] py-4 text-center">
                  No recent health activity recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5ECE7]">
                  {recentActivity.slice(0, 6).map((item, idx) => (
                    <li key={`${item.id || idx}`} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-[#1D7650] shrink-0" />
                        <span className="font-medium text-[#17251E] truncate">
                          {item.title || item.type}
                        </span>
                      </div>
                      <span className="text-[#718078] shrink-0">
                        {formatShortDate(item.date || item.timestamp)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Upcoming Appointments</CardTitle>
                <CardDescription>Scheduled clinician and checkup visits</CardDescription>
              </div>
              <Link href="/dashboard/appointments" className="text-xs font-semibold text-[#1D7650] hover:underline inline-flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length === 0 ? (
                <div className="text-center py-6 space-y-2">
                  <p className="text-xs text-[#718078]">No upcoming appointments scheduled.</p>
                  <Link href="/dashboard/appointments">
                    <Button size="sm" variant="outline">Schedule Appointment</Button>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#E5ECE7]">
                  {upcomingAppointments.slice(0, 4).map((apt) => (
                    <li key={apt.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#17251E] truncate">{apt.title}</div>
                        <div className="text-[#718078] truncate">
                          {apt.doctorName || 'Clinician'} {apt.location ? `• ${apt.location}` : ''}
                        </div>
                      </div>
                      <Badge variant="primary">{formatShortDate(apt.appointmentDate)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
