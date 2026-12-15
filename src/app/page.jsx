'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  BookOpen,
  Users,
  HeartPulse,
  MessageSquare,
  ShieldCheck,
  Clock,
  Activity,
  Pill,
  Stethoscope,
  ThumbsUp,
  Heart,
  Sparkles,
  Lock,
  Smile,
  Image as ImageIcon,
} from 'lucide-react';

const INTENT_TABS = [
  {
    id: 'community',
    label: 'Meet others like me',
    icon: Users,
    steps: [
      {
        num: '1',
        title: 'Share your story',
        description:
          'Introduce yourself to the community. Share as little, or as much, about your health journey and the support you are looking for.',
      },
      {
        num: '2',
        title: 'Find your community',
        description:
          'Browse condition and wellness communities where you can make helpful connections and be part of a respectful space.',
      },
      {
        num: '3',
        title: 'Join the discussion',
        description:
          'Find practical answers, offer encouragement, and feel supported by people who understand what you are going through.',
      },
    ],
  },
  {
    id: 'conditions',
    label: 'Learn about my condition',
    icon: BookOpen,
    steps: [
      {
        num: '1',
        title: 'Explore conditions',
        description:
          'Search our condition directory to read clear overviews and find communities focused on the topics you care about.',
      },
      {
        num: '2',
        title: 'Read health articles',
        description:
          'Browse educational guides across nutrition, sleep, preventive care, and daily habits in the HealthHub library.',
      },
      {
        num: '3',
        title: 'Save to My Health',
        description:
          'Keep conditions in your private Health Journey and decide if or when you ever want to display them on your profile.',
      },
    ],
  },
  {
    id: 'track',
    label: 'Track my health',
    icon: HeartPulse,
    steps: [
      {
        num: '1',
        title: 'Log daily metrics',
        description:
          'Record weight, blood pressure, heart rate, sleep, water intake, and nutrition in one organized dashboard.',
      },
      {
        num: '2',
        title: 'Manage medicines & visits',
        description:
          'Keep track of active medications, dose schedules, symptoms, and upcoming appointments in one place.',
      },
      {
        num: '3',
        title: 'Keep records private',
        description:
          'Your measurements, journal entries, and uploaded documents stay private by default under your control.',
      },
    ],
  },
];

export default function HomePage() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('community');

  const [articles, setArticles] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(true);

  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [communitiesError, setCommunitiesError] = useState('');

  const [conditions, setConditions] = useState([]);
  const [conditionsLoading, setConditionsLoading] = useState(true);

  const fetchArticles = useCallback(async (signal) => {
    setArticlesLoading(true);
    try {
      const res = await fetch('/api/health/articles?limit=2', { signal });
      if (!res.ok) return;
      const data = await res.json();
      setArticles(data.articles || []);
    } catch {
      // Fail silently for tab preview
    } finally {
      setArticlesLoading(false);
    }
  }, []);

  const fetchCommunities = useCallback(async (signal) => {
    setCommunitiesLoading(true);
    setCommunitiesError('');
    try {
      const res = await fetch('/api/communities?limit=3', { signal });
      if (!res.ok) throw new Error('Unable to load communities.');
      const data = await res.json();
      setCommunities(data.communities || []);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setCommunitiesError(err.message || 'Failed to load communities.');
      }
    } finally {
      setCommunitiesLoading(false);
    }
  }, []);

  const fetchConditions = useCallback(async (signal) => {
    setConditionsLoading(true);
    try {
      const res = await fetch('/api/conditions?limit=3', { signal });
      if (!res.ok) return;
      const data = await res.json();
      setConditions(data.conditions || []);
    } catch {
      // Fail silently for tab preview
    } finally {
      setConditionsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});

    fetchArticles(controller.signal);
    fetchCommunities(controller.signal);
    fetchConditions(controller.signal);

    return () => controller.abort();
  }, [fetchArticles, fetchCommunities, fetchConditions]);

  const currentTab = INTENT_TABS.find((t) => t.id === activeTab) || INTENT_TABS[0];

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#17251E]">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#E1F2EE] via-[#ECF7F4] to-[#E5F3F0] pt-10 pb-20 md:pt-14 md:pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-5">
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-normal tracking-tight leading-[1.07] text-[#17251E]">
              Find Your
              <br />
              Community.
              <br />
              Find Your
              <br />
              Strength.
            </h1>

            <p className="text-base sm:text-[17px] text-[#2E3D35] max-w-sm leading-relaxed">
              Harness the power of your health insights through shared experience, private tracking, and trusted resources.
            </p>
          </div>

          {/* Right Concentric Hexagon Network */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="relative w-full max-w-[520px] h-[360px] sm:h-[400px] flex items-center justify-center">
              {/* Concentric Dashed Rings */}
              <div
                aria-hidden="true"
                className="absolute w-[390px] h-[390px] rounded-full border border-dashed border-[#8EC6BA]/60"
              />
              <div
                aria-hidden="true"
                className="absolute w-[295px] h-[295px] rounded-full border border-dashed border-[#8EC6BA]/70"
              />
              <div
                aria-hidden="true"
                className="absolute w-[205px] h-[205px] rounded-full border border-dashed border-[#8EC6BA]/80"
              />

              {/* Central Hexagon Photo */}
              <div
                className="relative z-10 w-44 h-48 sm:w-48 sm:h-52 bg-[#1D7650] p-[2.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="relative w-full h-full bg-white overflow-hidden"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Image
                    src="/images/hero-wellness.jpg"
                    alt="HealthHub community wellness"
                    fill
                    priority
                    sizes="192px"
                    className="object-cover"
                  />
                </div>
              </div>

              {/* Upper Small Hexagon Photo */}
              <div
                className="hidden sm:block absolute top-8 left-1/2 -translate-x-16 z-20 w-16 h-[72px] bg-[#1D7650] p-[2px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="relative w-full h-full bg-white overflow-hidden"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Image
                    src="/images/healthy-food.jpg"
                    alt="Everyday wellness and nutrition"
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
              </div>

              {/* Bottom-Right Small Hexagon Node */}
              <div
                className="hidden sm:flex absolute bottom-6 right-1/3 z-20 w-16 h-[72px] bg-[#1D7650] p-[2px] items-center justify-center"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#E8F5E9] flex items-center justify-center text-[#124B35]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Users className="w-6 h-6" aria-hidden="true" />
                </div>
              </div>

              {/* Pale Outlined Hexagon Clusters */}
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-10 top-1/2 -translate-y-4 w-12 h-14 bg-[#8EC6BA]/60 p-[1.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#EAF6F3]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                />
              </div>
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-20 top-1/2 translate-y-4 w-11 h-12 bg-[#8EC6BA]/50 p-[1.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#EAF6F3]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                />
              </div>

              {/* Orbiting Icon Hexagons */}
              <div
                aria-hidden="true"
                className="absolute top-14 left-16 z-20 w-9 h-10 bg-[#8EC6BA] p-[1.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-white flex items-center justify-center text-[#1D7650]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                </div>
              </div>

              <div
                aria-hidden="true"
                className="absolute bottom-14 left-24 z-20 w-9 h-10 bg-[#8EC6BA] p-[1.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-white flex items-center justify-center text-[#124B35]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Upper-Right Quote Card */}
              <div className="hidden sm:block absolute top-10 right-0 z-30 max-w-[235px] bg-white border border-[#1D7650]/55 rounded-md px-4 py-3.5">
                <span
                  aria-hidden="true"
                  className="block text-3xl leading-none font-serif text-[#1D7650] -mt-6 mb-0.5 select-none"
                >
                  &ldquo;
                </span>
                <p className="text-xs text-[#1D7650] leading-relaxed">
                  Keep your health records private by default, and connect with supportive communities when you choose.
                </p>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#17251E] mt-2">
                  HEALTHHUB <span className="text-[#718078] font-normal">{'//'} PRIVACY FIRST</span>
                </p>
              </div>
            </div>

            {/* Subtle Dot Indicators */}
            <div aria-hidden="true" className="flex items-center gap-1.5 mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1D7650]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#8EC6BA]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#8EC6BA]" />
            </div>
          </div>
        </div>

        {/* Gentle Curved Bottom Transition */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 overflow-hidden leading-none pointer-events-none"
        >
          <svg
            viewBox="0 0 1440 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-7 sm:h-10"
            preserveAspectRatio="none"
          >
            <path d="M0 44C480 0 960 0 1440 44H0Z" fill="#FFFFFF" />
          </svg>
        </div>
      </section>

      {/* 2. "Getting started is easy!" Section */}
      <main className="flex-1 bg-gradient-to-b from-white via-white to-[#F2F9F7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 space-y-10">
          {/* Heading & Pill Selector */}
          <div className="text-center space-y-6">
            <h2 className="text-2xl sm:text-[28px] font-bold text-[#17251E]">
              Getting started is easy!
            </h2>

            <div className="inline-flex flex-wrap items-center justify-center gap-2 bg-[#EAF4F2] rounded-2xl sm:rounded-full p-2 sm:px-5 sm:py-2.5">
              <span className="text-sm font-bold text-[#17251E] px-2">I want to...</span>
              {INTENT_TABS.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#124B35] text-white'
                        : 'bg-white text-[#17251E] hover:bg-[#F7F9F7]'
                    }`}
                  >
                    <TabIcon className="w-4 h-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Numbered Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-1">
            {currentTab.steps.map((step) => (
              <div key={step.num} className="flex items-start gap-4">
                <span className="text-5xl font-light leading-none text-[#1D7650] select-none">
                  {step.num}
                </span>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#17251E]">{step.title}</h3>
                  <p className="text-xs text-[#44584D] leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* 3 Preview Cards Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: Profile Builder */}
            <div className="bg-white rounded-md border border-[#E5ECE7] p-6 flex flex-col items-center justify-between text-center gap-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#17251E]">
                PROFILE BUILDER
              </p>

              {/* Honeycomb Accent + Privacy Emblem */}
              <div className="relative flex items-center justify-center w-full py-1">
                <div
                  aria-hidden="true"
                  className="flex items-center gap-1 text-[#F5CE27]/70 mr-2"
                >
                  <span
                    className="w-7 h-8 border border-[#F5CE27]/70 block"
                    style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                  />
                  <span
                    className="w-7 h-8 border border-[#F5CE27]/50 block -mt-4"
                    style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                  />
                </div>

                <div className="w-16 h-16 rounded-full bg-[#E8F5E9] border border-[#1D7650]/30 flex items-center justify-center text-[#124B35] shrink-0">
                  <Lock className="w-7 h-7" aria-hidden="true" />
                </div>

                <div
                  aria-hidden="true"
                  className="flex items-center gap-1 text-[#F5CE27]/70 ml-2"
                >
                  <span
                    className="w-7 h-8 border border-[#F5CE27]/50 block -mt-4"
                    style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                  />
                  <span
                    className="w-7 h-8 border border-[#F5CE27]/70 block"
                    style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#17251E]">
                  HEALTHHUB MEMBER <span className="text-[#1D7650]">{'//'}</span>
                </p>
                <p className="text-xs text-[#5E7066]">Private by Default</p>
              </div>
            </div>

            {/* Card 2: Real Communities or Conditions */}
            <div className="bg-white rounded-md border border-[#E5ECE7] p-6 flex flex-col justify-between">
              {activeTab === 'conditions' ? (
                conditionsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-12 rounded" />
                    <Skeleton className="h-12 rounded" />
                  </div>
                ) : conditions.length === 0 ? (
                  <div className="text-xs text-[#5E7066] my-auto">
                    Explore conditions and related health resources in our directory.
                  </div>
                ) : (
                  <div className="divide-y divide-[#F0F5F2]">
                    {conditions.slice(0, 2).map((cond) => (
                      <Link
                        key={cond.id}
                        href={`/conditions/${cond.slug}`}
                        className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <Stethoscope className="w-4 h-4 text-[#1D7650] shrink-0 mt-1" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#17251E] group-hover:text-[#124B35] truncate">
                            {cond.name}
                          </p>
                          <p className="text-xs text-[#718078] truncate">{cond.category}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )
              ) : communitiesLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-12 rounded" />
                  <Skeleton className="h-12 rounded" />
                </div>
              ) : communitiesError ? (
                <ErrorState message={communitiesError} onRetry={() => fetchCommunities()} />
              ) : communities.length === 0 ? (
                <div className="text-xs text-[#5E7066] my-auto">
                  Communities will appear here once created.
                </div>
              ) : (
                <div className="divide-y divide-[#F0F5F2]">
                  {communities.slice(0, 2).map((comm) => (
                    <Link
                      key={comm.id}
                      href={`/communities/${comm.slug}`}
                      className="group flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <MessageSquare className="w-4 h-4 text-[#F5CE27] shrink-0 mt-1" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#17251E] group-hover:text-[#124B35] truncate">
                          {comm.name}
                        </p>
                        <p className="text-xs text-[#718078] truncate">
                          {comm._count?.members ?? 0} members &bull; {comm._count?.posts ?? 0} discussions
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Card 3: Discussion / Health Articles / Tracking Preview */}
            <div className="bg-white rounded-md border border-[#E5ECE7] p-6 flex flex-col justify-between gap-4">
              {activeTab === 'track' ? (
                <div className="space-y-3 my-auto">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/dashboard/measurements"
                      className="p-2.5 rounded border border-[#E5ECE7] hover:border-[#1D7650] text-xs font-semibold text-[#17251E] flex items-center gap-2"
                    >
                      <Activity className="w-4 h-4 text-[#124B35]" />
                      Vitals
                    </Link>
                    <Link
                      href="/dashboard/medicines"
                      className="p-2.5 rounded border border-[#E5ECE7] hover:border-[#1D7650] text-xs font-semibold text-[#17251E] flex items-center gap-2"
                    >
                      <Pill className="w-4 h-4 text-[#124B35]" />
                      Medicines
                    </Link>
                    <Link
                      href="/dashboard/sleep"
                      className="p-2.5 rounded border border-[#E5ECE7] hover:border-[#1D7650] text-xs font-semibold text-[#17251E] flex items-center gap-2"
                    >
                      <Clock className="w-4 h-4 text-[#124B35]" />
                      Sleep
                    </Link>
                    <Link
                      href="/dashboard/journal"
                      className="p-2.5 rounded border border-[#E5ECE7] hover:border-[#1D7650] text-xs font-semibold text-[#17251E] flex items-center gap-2"
                    >
                      <BookOpen className="w-4 h-4 text-[#124B35]" />
                      Journal
                    </Link>
                  </div>
                </div>
              ) : activeTab === 'conditions' ? (
                articlesLoading ? (
                  <div className="space-y-2.5">
                    <Skeleton className="h-10 rounded" />
                    <Skeleton className="h-10 rounded" />
                  </div>
                ) : articles.length === 0 ? (
                  <p className="text-xs text-[#5E7066] my-auto">
                    Published articles will appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-[#F0F5F2]">
                    {articles.slice(0, 2).map((article) => (
                      <Link
                        key={article.id}
                        href={`/health/articles/${article.slug}`}
                        className="group block py-2.5 first:pt-0 last:pb-0"
                      >
                        <p className="text-xs font-bold text-[#17251E] group-hover:text-[#124B35] line-clamp-1">
                          {article.title}
                        </p>
                        <p className="text-[11px] text-[#718078] mt-0.5">
                          {article.readTimeMinutes || 5} min read
                          {article.category?.name ? ` • ${article.category.name}` : ''}
                        </p>
                      </Link>
                    ))}
                  </div>
                )
              ) : (
                <>
                  <div className="space-y-3">
                    <p className="text-xs text-[#17251E] leading-relaxed">
                      Share questions, daily progress, or practical experiences with peers navigating similar health goals.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#17251E]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                        Applause
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                        Support
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                        Helpful
                      </span>
                    </div>
                  </div>
                  <Link
                    href={user ? '/community/feed' : '/communities'}
                    className="flex items-center justify-between border border-[#D5DED8] px-3 py-2 text-xs text-[#718078] hover:border-[#124B35] transition-colors"
                  >
                    <span>
                      {user ? 'Write a post in Community...' : 'Join a community to reply...'}
                    </span>
                    <span className="flex items-center gap-1.5 text-[#8A9A91]">
                      <Smile className="w-3.5 h-3.5" aria-hidden="true" />
                      <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 3. Pre-Footer CTA Banner */}
      <section className="bg-[#EAF4F2] border-t border-[#DCEAE6] py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 text-center sm:text-left">
          <h2 className="text-lg sm:text-xl font-bold text-[#17251E]">
            Join HealthHub to Take Control of Your Health Journey Today.
          </h2>
          <Link
            href={user ? '/dashboard' : '/register'}
            className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-bold text-[#17251E] bg-[#F5CE27] hover:bg-[#E5BE1A] transition-colors shrink-0"
          >
            {user ? 'Open Dashboard' : 'Join for Free'}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
