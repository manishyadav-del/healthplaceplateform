'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Activity,
  Users,
  Target,
  Clock,
  ShieldCheck,
  Lock,
  FileCheck2,
  Apple,
  HeartHandshake,
  Moon,
} from 'lucide-react';

const PLATFORM_FEATURES = [
  {
    title: 'Health Library',
    description: 'Clinically reviewed guides written in plain language.',
    href: '/health',
    icon: BookOpen,
  },
  {
    title: 'Private Health Journey',
    description: 'Log vitals, medications, symptoms, and lab documents.',
    href: '/dashboard/health-journey',
    icon: Activity,
  },
  {
    title: 'Peer Communities',
    description: 'Moderated support circles organized by health topic.',
    href: '/communities',
    icon: Users,
  },
  {
    title: 'Personal Goals',
    description: 'Set realistic nutrition, hydration, and sleep targets.',
    href: '/dashboard/goals',
    icon: Target,
  },
];

const CATEGORY_ICONS = [Apple, Activity, HeartHandshake, Moon];

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [articles, setArticles] = useState([]);
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHomepageData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, artRes, commRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/health/articles?limit=3'),
        fetch('/api/communities?limit=12'),
      ]);

      if (meRes.ok) {
        const meJson = await meRes.json();
        if (meJson?.user) setUser(meJson.user);
      }

      if (!artRes.ok || !commRes.ok) {
        throw new Error('Unable to load platform articles or communities.');
      }

      const artJson = await artRes.json();
      const commJson = await commRes.json();
      setArticles(artJson.articles || []);
      setCommunities(commJson.communities || []);
    } catch (err) {
      setError(err.message || 'Failed to load public platform content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomepageData();
  }, [loadHomepageData]);

  const dbCategories = Array.from(
    new Set(communities.map((c) => c.category).filter(Boolean))
  ).slice(0, 4);

  const popularCategories =
    dbCategories.length > 0
      ? dbCategories
      : ['Nutrition', 'Fitness', 'Mental Health', 'Sleep'];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F8] text-[#14231B]">
      <Navbar />

      {/* 1. Editorial Healthcare Hero */}
      <section className="bg-[#EEF6F0] border-b border-[#DCE8E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 md:pt-14 md:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#D4E4DA] text-xs font-semibold text-[#124B35]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D7650]" />
              Personal Health &amp; Wellness Platform
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-[#0E3627]">
              Live Healthier,
              <br />
              Live Happier
            </h1>

            <p className="text-base sm:text-[17px] text-[#465A4F] max-w-lg leading-relaxed">
              Keep your medical records organized, follow trusted health education, and connect with supportive communities—all in one private place.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link href={user ? '/dashboard' : '/register'}>
                <Button
                  size="lg"
                  className="rounded-full px-7 bg-[#124B35] hover:bg-[#0D3827] text-white"
                >
                  {user ? 'Open Dashboard' : 'Get Started'} <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/communities">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-full px-7 bg-white border-[#C9DDD0] text-[#124B35] hover:border-[#124B35]"
                >
                  Explore Communities
                </Button>
              </Link>
            </div>

            {/* Grounded Trust Indicators */}
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#4A5E53]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#1D7650]" /> Private by default
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-[#1D7650]" /> Reviewed health articles
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1D7650]" /> Encrypted document vault
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden shadow-md border border-[#D4E4DA] bg-white aspect-[16/10]">
              <img
                src="/images/hero-wellness.jpg"
                alt="Person enjoying outdoor morning walk for wellness"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Overlapping Core Pillars */}
      <section aria-label="Core platform features" className="relative z-10 -mt-11 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLATFORM_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <Link key={feat.title} href={feat.href} className="group">
                <div className="h-full bg-white rounded-xl border border-[#DFE9E2] shadow-xs hover:shadow-md hover:-translate-y-0.5 hover:border-[#B8D4C2] transition-all p-5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#EDF6F0] text-[#124B35] flex items-center justify-center shrink-0 group-hover:bg-[#124B35] group-hover:text-white transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#14231B] group-hover:text-[#124B35] transition-colors">
                        {feat.title}
                      </h2>
                      <p className="text-xs text-[#5E7066] leading-relaxed mt-1">
                        {feat.description}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#8AA093] group-hover:text-[#124B35] shrink-0 mt-0.5 transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Main Content Split: Health Articles (Left) + Community (Right) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Health Articles */}
          <section aria-labelledby="articles-heading" className="lg:col-span-7 space-y-5">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#E3ECE6] pb-3">
              <div>
                <h2 id="articles-heading" className="text-xl font-extrabold tracking-tight text-[#14231B]">
                  Health Articles
                </h2>
                <p className="text-xs text-[#5E7066] mt-0.5">
                  Practical, evidence-informed reading for everyday care
                </p>
              </div>
              <Link
                href="/health"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#124B35] hover:underline shrink-0"
              >
                Explore all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Skeleton className="h-64 rounded-xl" />
                <Skeleton className="h-64 rounded-xl" />
                <Skeleton className="h-64 rounded-xl" />
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={loadHomepageData} />
            ) : articles.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No published articles yet"
                description="Reviewed health education articles will appear here once published."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {articles.slice(0, 3).map((article) => (
                  <Link key={article.id} href={`/health/articles/${article.slug}`} className="group">
                    <article className="h-full bg-white rounded-xl border border-[#E3ECE6] hover:border-[#B8D4C2] hover:shadow-md transition-all overflow-hidden flex flex-col">
                      <div className="aspect-[16/10] bg-[#EDF6F0] overflow-hidden">
                        <img
                          src={article.featuredImage || '/images/healthy-food.jpg'}
                          alt={article.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div className="space-y-1.5">
                          {article.category?.name && (
                            <span className="inline-block text-[11px] font-semibold uppercase tracking-wide text-[#1D7650]">
                              {article.category.name}
                            </span>
                          )}
                          <h3 className="text-sm font-bold text-[#14231B] leading-snug line-clamp-2 group-hover:text-[#124B35] transition-colors">
                            {article.title}
                          </h3>
                          {article.excerpt && (
                            <p className="text-xs text-[#5E7066] leading-relaxed line-clamp-2">
                              {article.excerpt}
                            </p>
                          )}
                        </div>
                        <div className="pt-2 border-t border-[#F0F5F2] flex items-center justify-between text-[11px] text-[#6E8076]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {article.readTimeMinutes || 5} min read
                          </span>
                          <span>
                            {new Date(article.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Right Column: Community */}
          <section aria-labelledby="community-heading" className="lg:col-span-5 space-y-5">
            <div className="flex items-baseline justify-between gap-3 border-b border-[#E3ECE6] pb-3">
              <div>
                <h2 id="community-heading" className="text-xl font-extrabold tracking-tight text-[#14231B]">
                  Community
                </h2>
                <p className="text-xs text-[#5E7066] mt-0.5">
                  Peer discussions with optional anonymous posting
                </p>
              </div>
              <Link
                href="/communities"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#124B35] hover:underline shrink-0"
              >
                Join in <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Grounded Dark Green Community Card with Real Communities */}
            <div className="rounded-xl bg-[#124B35] text-white p-5 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold tracking-tight">Healthier Together</h3>
                <p className="text-xs text-[#D2E8DA] leading-relaxed">
                  Share experiences, ask questions, and connect with people managing similar health goals.
                </p>
              </div>

              {communities.length > 0 && (
                <div className="space-y-2 pt-1">
                  {communities.slice(0, 2).map((comm) => (
                    <Link
                      key={comm.id}
                      href={`/communities/${comm.slug}`}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{comm.name}</div>
                        <div className="text-[11px] text-[#C4E1CF] truncate">
                          {comm.category} • {comm._count?.members ?? 0} members
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#C4E1CF] shrink-0" />
                    </Link>
                  ))}
                </div>
              )}

              <div>
                <Link href="/communities">
                  <Button
                    size="sm"
                    className="rounded-full bg-white text-[#124B35] hover:bg-[#EDF6F0] font-semibold px-5"
                  >
                    Explore Communities <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            {/* Popular Categories */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5E7066]">
                Popular Topics
              </h3>
              <div className="flex flex-wrap gap-2">
                {popularCategories.map((label, idx) => {
                  const CatIcon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length];
                  return (
                    <Link
                      key={label}
                      href={`/communities?category=${encodeURIComponent(label)}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DCE8E0] text-xs font-medium text-[#14231B] hover:border-[#124B35] hover:text-[#124B35] transition-colors"
                    >
                      <CatIcon className="w-3.5 h-3.5 text-[#1D7650]" />
                      <span>{label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
