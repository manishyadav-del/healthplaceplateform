'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Search,
  Pill,
  ShieldCheck,
  CalendarCheck,
  ArrowUp,
  ArrowRight,
  Stethoscope,
} from 'lucide-react';

const TREATMENT_CATEGORIES = [
  { id: 'ALL', label: 'See all' },
  { id: 'Prescription drugs', label: 'Prescription drugs' },
  { id: 'Over-the-counter', label: 'Over the counter drugs' },
  { id: 'Supplements', label: 'Supplements' },
  { id: 'Physical therapy', label: 'Physical therapy' },
  { id: 'Equipment', label: 'Equipment' },
  { id: 'Procedures', label: 'Procedures' },
];

const REFERENCE_TREATMENTS = [
  {
    name: 'Blood Pressure Medication',
    category: 'Prescription drugs',
    purpose: 'Clinician-prescribed daily support for cardiovascular management.',
    trackingFocus: 'Daily schedule, blood pressure readings, and morning/evening logs',
  },
  {
    name: 'Pain & Inflammation Relief (OTC)',
    category: 'Over-the-counter',
    purpose: 'Short-term symptom relief used according to package or clinician guidance.',
    trackingFocus: 'Dose timing, stomach comfort notes, and symptom severity',
  },
  {
    name: 'Vitamin D3 Supplement',
    category: 'Supplements',
    purpose: 'Nutritional supplementation to support bone and general wellness.',
    trackingFocus: 'Daily intake consistency and lab follow-up reminders',
  },
  {
    name: 'Guided Physical Therapy',
    category: 'Physical therapy',
    purpose: 'Structured mobility, strength, and rehabilitation exercises.',
    trackingFocus: 'Session dates, mobility progress, and post-session soreness',
  },
  {
    name: 'Home Blood Pressure Monitor',
    category: 'Equipment',
    purpose: 'At-home cuff device for recording systolic, diastolic, and pulse readings.',
    trackingFocus: 'Morning & evening measurements synced to My Health',
  },
  {
    name: 'Routine Preventive Screening',
    category: 'Procedures',
    purpose: 'Scheduled diagnostic checkups and follow-up lab appointments.',
    trackingFocus: 'Appointment dates, preparation notes, and uploaded reports',
  },
];

export default function TreatmentsPage() {
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const filteredTreatments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REFERENCE_TREATMENTS.filter((item) => {
      const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.purpose.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [search, selectedCategory]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#17251E]">
      <Navbar />

      {/* 1. Mint-Teal Hero Band */}
      <section className="bg-gradient-to-b from-[#E1F2EE] via-[#ECF7F4] to-white border-b border-[#E5ECE7] py-12 md:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left Copy & Search */}
          <div className="md:col-span-6 space-y-4">
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-[#17251E]">
              Treatments
            </h1>
            <p className="text-sm sm:text-base text-[#44584D] leading-relaxed max-w-md">
              Explore treatment categories and privately track your medications, schedules, and personal observations in one place.
            </p>

            <div className="relative max-w-md pt-1">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Start typing to find a treatment"
                aria-label="Search treatments"
                className="w-full h-11 pl-4 pr-10 text-sm bg-white border border-[#DCE5DF] rounded-full shadow-xs text-[#17251E] placeholder-[#8A9A91] focus:outline-none focus:ring-2 focus:ring-[#124B35]/15 focus:border-[#124B35]"
              />
              <Search
                className="w-4 h-4 text-[#718078] absolute right-4 top-1/2 -translate-y-1/2 mt-0.5 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Right Hexagon + Tracking Preview Visual */}
          <div className="md:col-span-6 flex items-center justify-center">
            <div className="relative flex items-center gap-4">
              <div
                className="w-32 h-36 bg-[#1D7650] p-[2.5px] shrink-0 shadow-sm"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#E8F5E9] flex items-center justify-center text-[#124B35]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Pill className="w-11 h-11" aria-hidden="true" />
                </div>
              </div>

              <div className="bg-white/95 border border-[#1D7650]/40 rounded-lg p-4 shadow-sm max-w-[230px] space-y-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#124B35]">
                  PERSONAL MEDICATION LOG
                </p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#5E7066]">
                    <span>Schedule adherence</span>
                    <span className="font-semibold text-[#124B35]">Tracked</span>
                  </div>
                  <div className="h-2 w-full bg-[#E8F5E9] rounded-full overflow-hidden">
                    <div className="h-full w-3/4 bg-[#1D7650] rounded-full" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#5E7066]">
                    <span>Side-effect notes</span>
                    <span className="font-semibold text-[#17251E]">Private</span>
                  </div>
                  <div className="h-2 w-full bg-[#FDECEC] rounded-full overflow-hidden">
                    <div className="h-full w-1/3 bg-[#D9534F]/80 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* 2. Three Value Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Column 1 */}
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[#17251E]">Private records</h2>
                <p className="text-xs text-[#5E7066] leading-relaxed">
                  Maintain your own list of clinician-prescribed medicines, supplements, and daily schedules.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#E5ECE7] p-5 shadow-xs space-y-3 min-h-[155px] flex flex-col justify-between">
                <span className="text-2xl font-serif leading-none text-[#1D7650]">&ldquo;</span>
                <p className="text-xs text-[#17251E] leading-relaxed">
                  Keeping an accurate record of doses, start dates, and personal observations helps make every doctor visit clearer.
                </p>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#124B35]">
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PRIVATE BY DEFAULT</span>
                </div>
              </div>
            </div>

            {/* Column 2 */}
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[#17251E]">Log &amp; organize</h2>
                <p className="text-xs text-[#5E7066] leading-relaxed">
                  Mark scheduled doses as taken, missed, or skipped and keep notes on how you feel over time.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#E5ECE7] p-5 shadow-xs space-y-3 min-h-[155px] flex flex-col justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-center text-[#718078]">
                  YOUR SCHEDULE SUMMARY
                </p>
                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#5E7066] shrink-0">Active medicines</span>
                    <div className="flex-1 h-2.5 bg-[#F0F5F2] rounded-sm overflow-hidden">
                      <div className="h-full w-4/5 bg-[#1D7650]" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#5E7066] shrink-0">Dose logs</span>
                    <div className="flex-1 h-2.5 bg-[#F0F5F2] rounded-sm overflow-hidden">
                      <div className="h-full w-2/3 bg-[#124B35]" />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#718078]">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                  <span>Synced to your Health Timeline</span>
                </div>
              </div>
            </div>

            {/* Column 3 */}
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[#17251E]">Trend data</h2>
                <p className="text-xs text-[#5E7066] leading-relaxed">
                  Review your own adherence history and reported observations across weeks or months.
                </p>
              </div>
              <div className="bg-white rounded-xl border border-[#E5ECE7] p-5 shadow-xs space-y-3 min-h-[155px] flex flex-col justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-center text-[#718078]">
                  OBSERVATION TIMELINE
                </p>
                <div className="flex items-end justify-center gap-6 h-16 pt-2 border-b border-[#E5ECE7]">
                  <div className="w-14 h-12 bg-[#E8A23A]/80 rounded-t-sm" />
                  <div className="w-14 h-7 bg-[#1D7650]/70 rounded-t-sm" />
                </div>
                <div className="flex items-center justify-center gap-6 text-[10px] text-[#718078]">
                  <span>First Month</span>
                  <span>Ongoing</span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Browse by Category */}
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold text-[#17251E]">Browse by category</h2>
              {selectedCategory !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className="text-xs font-medium text-[#1D7650] hover:underline"
                >
                  See all
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {TREATMENT_CATEGORIES.filter((c) => c.id !== 'ALL').map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === cat.id ? 'ALL' : cat.id))
                    }
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      isSelected
                        ? 'bg-[#E8F5E9] border-[#1D7650] text-[#124B35]'
                        : 'bg-white border-[#E5ECE7] text-[#1D7650] hover:border-[#1D7650]/50'
                    }`}
                  >
                    <span className="text-xs font-semibold block leading-snug">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Common Treatments Reference Table */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#17251E]">Common treatment categories</h2>
              <Link
                href={user ? '/dashboard/medicines' : '/login'}
                className="text-xs font-semibold text-[#124B35] hover:underline inline-flex items-center gap-1"
              >
                {user ? 'Go to My Medicines' : 'Sign in to track your medications'}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {filteredTreatments.length === 0 ? (
              <EmptyState
                icon={Stethoscope}
                title="No matching treatments"
                description="Try clearing your search or selecting a different category."
                actionLabel="Reset Filters"
                onAction={() => {
                  setSearch('');
                  setSelectedCategory('ALL');
                }}
              />
            ) : (
              <div className="bg-white border border-[#E5ECE7] rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px]">
                  <thead>
                    <tr className="border-b border-[#E5ECE7] text-[10px] font-bold uppercase tracking-wider text-[#718078]">
                      <th className="py-3 px-4">Treatment</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Overview</th>
                      <th className="py-3 px-4">What You Can Track</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F5F2] text-xs">
                    {filteredTreatments.map((item) => (
                      <tr key={item.name} className="hover:bg-[#F7F9F7]/70 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-[#124B35]">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-4 text-[#44584D]">{item.category}</td>
                        <td className="py-3.5 px-4 text-[#5E7066] max-w-xs">{item.purpose}</td>
                        <td className="py-3.5 px-4 text-[#5E7066] max-w-xs">
                          {item.trackingFocus}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={user ? '/dashboard/medicines' : '/register'}
                            className="inline-flex items-center gap-1 font-semibold text-[#1D7650] hover:text-[#124B35] hover:underline"
                          >
                            {user ? 'Log in My Health' : 'Track privately'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-[11px] text-[#718078]">
              Educational overview only. HealthHub does not recommend treatments, prescribe dosages, or replace guidance from a qualified clinician.
            </p>
          </section>

          {/* 5. Bottom CTA + Back to Top */}
          <div className="pt-4 text-center space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#17251E]">
              Organize your medications, schedules, and health observations in one private place!
            </h2>
            <div>
              <Link
                href={user ? '/dashboard/medicines' : '/register'}
                className="inline-flex items-center justify-center px-8 py-3 text-sm font-bold text-[#17251E] bg-[#F5CE27] hover:bg-[#E5BE1A] transition-colors"
              >
                {user ? 'Open My Medicines' : 'Join now!'}
              </Link>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={scrollToTop}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D7650] hover:text-[#124B35]"
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                Back to top
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
