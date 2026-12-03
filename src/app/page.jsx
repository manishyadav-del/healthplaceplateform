'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  Heart,
  ShieldCheck,
  Lock,
  ArrowRight,
  BookOpen,
  Activity,
  Users,
  Target,
  Leaf,
  Calendar,
} from 'lucide-react';

const PLATFORM_FEATURES = [
  {
    step: '01',
    title: 'Learn',
    description: 'Reliable health information and clinically reviewed educational articles.',
    href: '/health',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Track',
    description: 'Private health records, symptoms, medicines, measurements, and appointments.',
    href: '/dashboard/health-journey',
    icon: Activity,
  },
  {
    step: '03',
    title: 'Connect',
    description: 'Supportive health communities and shared lived experiences.',
    href: '/communities',
    icon: Users,
  },
  {
    step: '04',
    title: 'Improve',
    description: 'Personal goals, daily reminders, and sustainable healthy habits.',
    href: '/dashboard/goals',
    icon: Target,
  },
];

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
        fetch('/api/health/articles?limit=3', { cache: 'no-store' }),
        fetch('/api/communities', { cache: 'no-store' }),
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
      setCommunities((commJson.communities || []).slice(0, 6));
    } catch (err) {
      setError(err.message || 'Failed to load public platform content.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHomepageData();
  }, [loadHomepageData]);

  const uniqueCategories = Array.from(
    new Set(communities.map((c) => c.category).filter(Boolean))
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#E8F5E9]/70 via-white to-[#E8F5E9]/40 border-b border-[#E5ECE7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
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
              A platform to learn about health, privately track your health journey, connect with communities, and build healthier habits.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href={user ? '/dashboard' : '/register'}>
                <Button size="lg" className="px-6">
                  {user ? 'Open Dashboard' : 'Get Started'} <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/communities">
                <Button size="lg" variant="outline" className="px-6 border-[#124B35]/30 text-[#124B35]">
                  Explore Communities
                </Button>
              </Link>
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

          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-[#E5ECE7] bg-white shadow-sm aspect-[16/10]">
              <img
                src="/images/hero-wellness.jpg"
                alt="Healthy active lifestyle outdoors"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* 2. Platform Features: Learn, Track, Connect, Improve */}
        <section aria-labelledby="features-heading" className="space-y-6">
          <div>
            <h2 id="features-heading" className="text-2xl font-bold text-[#17251E]">
              Built Around Four Core Pillars
            </h2>
            <p className="text-sm text-[#718078] mt-1">
              Everything you need to understand, organize, and improve your personal well-being.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLATFORM_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link key={feat.title} href={feat.href}>
                  <Card hover className="h-full rounded-2xl">
                    <CardContent className="p-6 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#124B35] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-[#718078]">{feat.step}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#17251E]">{feat.title}</h3>
                      <p className="text-xs text-[#718078] leading-relaxed">{feat.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Community Section */}
        <section aria-labelledby="community-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 id="community-heading" className="text-2xl font-bold text-[#17251E]">
                Health Communities
              </h2>
              <p className="text-sm text-[#718078] mt-1">
                Connect with supportive peer circles organized by topic and shared experience.
              </p>
            </div>
            <Link href="/communities">
              <Button variant="outline" size="sm">
                Explore Communities <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
              <Skeleton className="h-32" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadHomepageData} />
          ) : communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No communities available yet"
              description="Health support communities will appear here once published."
            />
          ) : (
            <div className="space-y-4">
              {uniqueCategories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {uniqueCategories.map((cat) => (
                    <Link key={cat} href={`/communities?category=${encodeURIComponent(cat)}`}>
                      <Badge variant="primary" className="px-3 py-1 hover:bg-[#D1ECD5]">
                        {cat}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {communities.slice(0, 3).map((comm) => (
                  <Link key={comm.id} href={`/communities/${comm.slug}`}>
                    <Card hover className="h-full rounded-2xl">
                      <CardContent className="p-5 space-y-2.5">
                        <Badge variant="primary">{comm.category}</Badge>
                        <h3 className="text-base font-bold text-[#17251E]">{comm.name}</h3>
                        <p className="text-xs text-[#718078] line-clamp-2">{comm.description}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 4. Published Health Articles */}
        <section aria-labelledby="articles-heading" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 id="articles-heading" className="text-2xl font-bold text-[#17251E]">
                Health Articles
              </h2>
              <p className="text-sm text-[#718078] mt-1">
                Reviewed educational resources to help you make informed everyday choices.
              </p>
            </div>
            <Link href="/health">
              <Button variant="outline" size="sm">
                Browse All Articles <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
              <Skeleton className="h-44" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={loadHomepageData} />
          ) : articles.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No published articles yet"
              description="Reviewed educational articles will appear here once published."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {articles.map((art) => (
                <Link key={art.id} href={`/health/${art.slug}`}>
                  <Card hover className="h-full rounded-2xl flex flex-col justify-between">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="primary">{art.category?.name || 'Health Guide'}</Badge>
                        <span className="text-[11px] text-[#718078] inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(art.lastReviewedAt || art.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[#17251E] line-clamp-2">
                        {art.title}
                      </h3>
                      <p className="text-xs text-[#718078] line-clamp-3">{art.excerpt}</p>
                      <div className="pt-2 border-t border-[#E5ECE7] text-[11px] font-medium text-[#1D7650]">
                        {art.reviewerName || 'Editorial Reviewed'}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* 5. Final CTA */}
        <section className="rounded-2xl bg-[#124B35] text-white px-6 py-8 md:px-10 flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#1D7650] flex items-center justify-center shrink-0">
              <Leaf className="w-6 h-6 text-[#A5D6A7]" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg md:text-xl font-bold">
                Start Documenting Your Health Journey Today
              </h2>
              <p className="text-xs text-[#D1ECD5]">
                Create a free, private account to track your records, learn from trusted guides, and connect safely.
              </p>
            </div>
          </div>
          <Link href={user ? '/dashboard' : '/register'} className="shrink-0">
            <Button className="bg-white text-[#124B35] hover:bg-[#E8F5E9] px-6">
              {user ? 'Go to Dashboard' : 'Create Free Account'} <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
