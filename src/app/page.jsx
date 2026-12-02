'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import {
  Heart,
  ShieldCheck,
  Lock,
  ArrowRight,
  ChevronRight,
  BarChart3,
  Pill,
  Calendar,
  BookMarked,
  FileText,
  BookOpen,
  Users,
  Download,
  Scale,
  HeartPulse,
  Moon,
  Droplets,
  Apple,
  Activity,
  Leaf,
  Star,
} from 'lucide-react';

const PREVIEW_CARDS = [
  {
    key: 'weight',
    title: 'Weight',
    sampleValue: '70 kg',
    sampleNote: 'Sample preview',
    icon: Scale,
    accent: '#1D7650',
    bg: '#E8F5E9',
    points: '0,28 20,24 40,26 60,18 80,20 100,14',
  },
  {
    key: 'bp',
    title: 'Blood Pressure',
    sampleValue: '120/80 mmHg',
    sampleNote: 'Sample preview',
    icon: HeartPulse,
    accent: '#D9534F',
    bg: '#FDECEC',
    points: '0,22 20,25 40,19 60,23 80,18 100,20',
  },
  {
    key: 'sleep',
    title: 'Sleep',
    sampleValue: '7h 30m',
    sampleNote: 'Sample preview',
    icon: Moon,
    accent: '#6D28D9',
    bg: '#F3E8FF',
    points: '0,26 20,20 40,22 60,14 80,18 100,12',
  },
  {
    key: 'water',
    title: 'Water',
    sampleValue: '1.8 L',
    sampleNote: 'Sample preview',
    icon: Droplets,
    accent: '#0284C7',
    bg: '#E0F2FE',
    points: '0,30 20,24 40,20 60,22 80,14 100,10',
  },
  {
    key: 'calories',
    title: 'Calories',
    sampleValue: '1,450 kcal',
    sampleNote: 'Sample preview',
    icon: Apple,
    accent: '#E8A23A',
    bg: '#FEF6E8',
    points: '0,28 20,20 40,24 60,16 80,18 100,15',
  },
  {
    key: 'hr',
    title: 'Heart Rate',
    sampleValue: '72 bpm',
    sampleNote: 'Sample preview',
    icon: Activity,
    accent: '#1D7650',
    bg: '#E8F5E9',
    points: '0,24 20,22 40,20 60,23 80,17 100,16',
  },
];

const FEATURE_MODULES = [
  {
    title: 'Health Tracking',
    desc: 'Measurements, nutrition, sleep & more',
    href: '/dashboard/measurements',
    icon: BarChart3,
  },
  {
    title: 'Medications',
    desc: 'Track and manage your medicines',
    href: '/dashboard/medications',
    icon: Pill,
  },
  {
    title: 'Appointments',
    desc: 'Book and manage appointments',
    href: '/dashboard/appointments',
    icon: Calendar,
  },
  {
    title: 'Health Journal',
    desc: 'Record your thoughts and progress',
    href: '/dashboard/journal',
    icon: BookMarked,
  },
  {
    title: 'Medical Documents',
    desc: 'Keep your reports safe',
    href: '/dashboard/documents',
    icon: FileText,
  },
  {
    title: 'Health Articles',
    desc: 'Learn from trusted health resources',
    href: '/health',
    icon: BookOpen,
  },
  {
    title: 'Communities',
    desc: 'Connect with others',
    href: '/communities',
    icon: Users,
  },
  {
    title: 'Reports & Exports',
    desc: 'Download your health data',
    href: '/dashboard/reports',
    icon: Download,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'This platform has helped me track my health better and stay organized. Highly recommended!',
    name: 'Priya Sharma',
    location: 'Delhi, India',
    initials: 'PS',
  },
  {
    quote: 'Simple, clean and very helpful. I love the health journey feature.',
    name: 'Amit Verma',
    location: 'Lucknow, India',
    initials: 'AV',
  },
  {
    quote: 'A complete health companion in one place. Amazing platform!',
    name: 'Neha Singh',
    location: 'Noida, India',
    initials: 'NS',
  },
];

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) {
          setUser(d.user);
          fetch('/api/dashboard/overview', { cache: 'no-store' })
            .then((ov) => (ov.ok ? ov.json() : null))
            .then((ovJson) => {
              if (ovJson) setOverview(ovJson);
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const getMetricDisplay = (card) => {
    if (!overview) {
      return { value: card.sampleValue, note: card.sampleNote };
    }
    const m = overview.measurements || {};
    if (card.key === 'weight') {
      return m.WEIGHT?.latest
        ? { value: `${m.WEIGHT.latest.value} ${m.WEIGHT.latest.unit || 'kg'}`, note: 'Recorded' }
        : { value: 'No record', note: 'Add weight' };
    }
    if (card.key === 'bp') {
      return m.BLOOD_PRESSURE?.latest
        ? { value: `${m.BLOOD_PRESSURE.latest.systolic}/${m.BLOOD_PRESSURE.latest.diastolic} mmHg`, note: 'Recorded' }
        : { value: 'No record', note: 'Add reading' };
    }
    if (card.key === 'sleep') {
      return overview.sleep?.durationHours
        ? { value: `${overview.sleep.durationHours} hrs`, note: overview.sleep.quality || 'Recorded' }
        : { value: 'No record', note: 'Log sleep' };
    }
    if (card.key === 'water') {
      return {
        value: `${((overview.hydration?.todayPlainWaterMl || 0) / 1000).toFixed(1)} L`,
        note: 'Today',
      };
    }
    if (card.key === 'calories') {
      return {
        value: `${Math.round(overview.nutrition?.todayCalories || 0)} kcal`,
        note: 'Today',
      };
    }
    return m.HEART_RATE?.latest
      ? { value: `${m.HEART_RATE.latest.value} bpm`, note: 'Recorded' }
      : { value: 'No record', note: 'Add pulse' };
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#E8F5E9]/70 via-white to-[#E8F5E9]/50 border-b border-[#E5ECE7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E5ECE7] text-xs font-semibold text-[#124B35] shadow-sm">
              <Heart className="w-3.5 h-3.5 fill-[#1D7650] text-[#1D7650]" />
              <span>Your Health, Our Priority</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-[#17251E]">
              <span className="text-[#1D7650]">Live</span> Healthier,
              <br />
              Live Happier
            </h1>

            <p className="text-base text-[#718078] max-w-lg leading-relaxed">
              Track your health, get expert knowledge, connect with a supportive community and take charge of your well-being.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href={user ? '/dashboard' : '/register'}>
                <Button size="lg" className="px-6">
                  Start Your Journey <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <a href="#features">
                <Button size="lg" variant="outline" className="px-6 border-[#124B35]/30 text-[#124B35]">
                  Explore Features
                </Button>
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-5 text-xs font-medium text-[#718078]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1D7650]" /> Secure &amp; Private
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#1D7650]" /> Your Data Is Yours
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-[#1D7650]" /> Health First
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 relative">
            <div className="relative rounded-2xl overflow-hidden border border-[#E5ECE7] bg-white shadow-sm aspect-[16/10]">
              <img
                src="/images/hero-wellness.jpg"
                alt="Healthy active lifestyle outdoors"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3.5 py-2 rounded-xl border border-[#E5ECE7] text-right shadow-sm">
                <p className="text-xs font-bold text-[#124B35]">A Healthier You...</p>
                <p className="text-[11px] text-[#718078]">A Better Tomorrow</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* 2. Your Health at a Glance */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-[#17251E]">Your Health at a Glance</h2>
              <p className="text-xs text-[#718078] mt-0.5">
                {user
                  ? 'Your latest recorded health metrics in one place'
                  : 'Track your key health metrics in one place (sign in to view your live records)'}
              </p>
            </div>
            <Link href={user ? '/dashboard' : '/login'}>
              <Button size="sm">
                View Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {PREVIEW_CARDS.map((card) => {
              const Icon = card.icon;
              const display = getMetricDisplay(card);
              return (
                <div
                  key={card.key}
                  className="bg-white rounded-xl border border-[#E5ECE7] p-4 flex flex-col justify-between gap-3 shadow-[0_1px_2px_rgba(18,75,53,0.04)]"
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: card.bg, color: card.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#718078] truncate">
                        {card.title}
                      </div>
                      <div className="text-sm font-bold text-[#17251E] truncate">
                        {display.value}
                      </div>
                      <div className="text-[10px] font-medium" style={{ color: card.accent }}>
                        {display.note}
                      </div>
                    </div>
                  </div>

                  <svg viewBox="0 0 100 34" className="w-full h-8 overflow-visible" aria-hidden="true">
                    <polyline
                      fill="none"
                      stroke={card.accent}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={card.points}
                    />
                  </svg>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. Everything You Need for Better Health */}
        <section id="features" className="space-y-5">
          <div>
            <h2 className="text-2xl font-bold text-[#17251E]">Everything You Need for Better Health</h2>
            <p className="text-xs text-[#718078] mt-0.5">
              Comprehensive tools to monitor, manage and improve your health
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Link
                  key={mod.title}
                  href={mod.href}
                  className="bg-white rounded-xl border border-[#E5ECE7] p-4 flex items-center justify-between gap-3 hover:border-[#124B35] hover:shadow-sm transition-all group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#1D7650] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#17251E] truncate">{mod.title}</div>
                      <div className="text-xs text-[#718078] truncate">{mod.desc}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#718078] group-hover:text-[#124B35] shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. Two Feature Promo Cards */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#124B35] text-white overflow-hidden border border-[#0E3B29] grid grid-cols-1 sm:grid-cols-5 items-center">
            <div className="sm:col-span-3 p-6 space-y-3">
              <div className="flex items-center gap-2 text-lg font-bold">
                <Users className="w-5 h-5 text-[#A5D6A7]" />
                <span>Join Our Health Community</span>
              </div>
              <p className="text-xs text-[#D1ECD5]">
                Share experiences, get support and grow together
              </p>
              <div className="pt-1">
                <Link href="/communities">
                  <Button variant="outline" size="sm" className="bg-white text-[#124B35] border-white hover:bg-[#E8F5E9]">
                    Explore Communities <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="sm:col-span-2 h-40 sm:h-full bg-[#1D7650]/40 flex items-center justify-center p-6">
              <div className="relative w-28 h-28 rounded-full bg-[#E8F5E9]/15 border border-[#A5D6A7]/40 flex items-center justify-center">
                <Users className="w-12 h-12 text-[#A5D6A7]" />
                <Heart className="w-5 h-5 text-white fill-white absolute -top-1 -right-1 bg-[#1D7650] rounded-full p-1" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-[#E8F5E9] text-[#17251E] overflow-hidden border border-[#C5E1C8] grid grid-cols-1 sm:grid-cols-5 items-center">
            <div className="sm:col-span-3 p-6 space-y-3">
              <div className="flex items-center gap-2 text-lg font-bold text-[#124B35]">
                <BookOpen className="w-5 h-5 text-[#1D7650]" />
                <span>Trusted Health Articles</span>
              </div>
              <p className="text-xs text-[#718078]">
                Reliable information for a healthier life
              </p>
              <div className="pt-1">
                <Link href="/health">
                  <Button variant="outline" size="sm" className="bg-white text-[#124B35] border-[#C5E1C8]">
                    Browse Articles <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="sm:col-span-2 h-40 sm:h-full">
              <img
                src="/images/healthy-food.jpg"
                alt="Fresh berries and nutritious food"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* 5. What Our Users Say */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#17251E]">What Our Users Say</h2>
              <p className="text-xs text-[#718078] mt-0.5">Real stories. Real progress.</p>
            </div>
            <Link href="/communities" className="text-xs font-semibold text-[#124B35] hover:underline inline-flex items-center gap-1">
              View Communities <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="bg-white rounded-xl border border-[#E5ECE7] p-5 flex items-start gap-4 shadow-[0_1px_2px_rgba(18,75,53,0.04)]"
              >
                <div className="w-12 h-12 rounded-full bg-[#E8F5E9] text-[#124B35] font-bold text-sm flex items-center justify-center shrink-0">
                  {t.initials}
                </div>
                <div className="space-y-2 flex-1">
                  <p className="text-xs text-[#17251E] italic leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <div className="text-xs font-bold text-[#17251E]">{t.name}</div>
                      <div className="text-[11px] text-[#718078]">{t.location}</div>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#E8A23A]">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} className="w-3 h-3 fill-[#E8A23A]" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Bottom CTA Banner */}
        <section className="rounded-2xl bg-[#124B35] text-white px-6 py-7 md:px-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#1D7650] flex items-center justify-center shrink-0">
              <Leaf className="w-6 h-6 text-[#A5D6A7]" />
            </div>
            <div>
              <h2 className="text-lg md:text-xl font-bold">
                Take the First Step Towards a Healthier Life
              </h2>
              <p className="text-xs text-[#D1ECD5]">
                Start tracking, learning and connecting today.
              </p>
            </div>
          </div>
          <Link href={user ? '/dashboard' : '/register'} className="shrink-0">
            <Button className="bg-white text-[#124B35] hover:bg-[#E8F5E9] px-6">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
