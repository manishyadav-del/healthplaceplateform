'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  Heart,
  Sparkles,
  ArrowUpRight,
  Users,
  BookOpen,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';

const VALUE_PILLARS = [
  { title: 'Listen', subtitle: 'Be heard without judgment' },
  { title: 'Connect', subtitle: 'Meet people with shared experiences' },
  { title: 'Learn', subtitle: 'Discover practical experience' },
  { title: 'Support', subtitle: 'Give and receive encouragement' },
];

const TOPIC_GLYPHS = ['◌', '♡', '☼', '✿', '⌁', '✧'];

export default function HomePage() {
  const [user, setUser] = useState(null);

  const [communities, setCommunities] = useState([]);
  const [communitiesLoading, setCommunitiesLoading] = useState(true);
  const [communitiesError, setCommunitiesError] = useState('');

  const [articles, setArticles] = useState([]);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [articlesError, setArticlesError] = useState('');

  const fetchCommunities = useCallback(async (signal) => {
    setCommunitiesLoading(true);
    setCommunitiesError('');
    try {
      const res = await fetch('/api/communities?limit=6', { signal });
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

  const fetchArticles = useCallback(async (signal) => {
    setArticlesLoading(true);
    setArticlesError('');
    try {
      const res = await fetch('/api/health/articles?limit=3', { signal });
      if (!res.ok) throw new Error('Unable to load health resources.');
      const data = await res.json();
      setArticles(data.articles || []);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setArticlesError(err.message || 'Failed to load health resources.');
      }
    } finally {
      setArticlesLoading(false);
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

    fetchCommunities(controller.signal);
    fetchArticles(controller.signal);

    return () => controller.abort();
  }, [fetchCommunities, fetchArticles]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#18372f]">
      <Navbar />

      <main className="flex-1">
        {/* 1. Warm Cream Hero */}
        <section className="bg-[#fbfaf6] py-14 md:py-20 px-4 sm:px-6 lg:px-[9%]">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-[440px]">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53] mb-3.5">
                YOU DON&apos;T HAVE TO FIGURE IT OUT ALONE
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold leading-[1.08] tracking-[-0.04em] text-[#18372f] mb-5">
                Real people.
                <br />
                <em className="not-italic text-[#176b53]">Shared experiences.</em>
                <br />
                Stronger together.
              </h1>
              <p className="text-[16px] text-[#718078] max-w-[490px] leading-relaxed mb-7">
                Connect with people who understand your health journey, learn from their experiences, and find support at every step.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={user ? '/community/feed' : '/communities'}
                  className="inline-block bg-[#176b53] hover:bg-[#124b3b] text-white px-5 py-3.5 rounded-[7px] text-[13px] font-bold transition-colors"
                >
                  Find your community &rarr;
                </Link>
                <a
                  href="#how"
                  className="text-[#176b53] hover:underline text-[13px] font-bold"
                >
                  See how it works
                </a>
              </div>

              <div className="flex items-center gap-3.5 mt-10 text-xs">
                <span className="bg-[#e7eee7] text-[#176b53] font-extrabold rounded-full px-3 py-2 tracking-wide">
                  J &nbsp;M &nbsp;A &nbsp;+
                </span>
                <div>
                  <strong className="block text-[#18372f]">A community that listens</strong>
                  <small className="block text-[#718078] text-[11px]">
                    Support, knowledge, and connection
                  </small>
                </div>
              </div>
            </div>

            {/* Right Stylized Circle + Floating Cards */}
            <div className="relative h-[340px] sm:h-[360px] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] rounded-full bg-[#e5eee6]"
              />

              {/* Stylized Community Silhouettes */}
              <div aria-hidden="true" className="absolute w-[280px] sm:w-[300px] h-[220px] flex items-end justify-center">
                <div className="relative w-full h-full">
                  <div className="absolute left-1 bottom-0 w-[86px] sm:w-[95px] h-[155px] rounded-[50px_50px_12px_12px] bg-[#719a82] -rotate-6">
                    <div className="w-[60px] h-[64px] rounded-full bg-[#654b40] absolute -top-11 left-3.5" />
                  </div>
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[92px] sm:w-[98px] h-[195px] rounded-[50px_50px_12px_12px] bg-[#e6b28f] z-10">
                    <div className="w-[62px] h-[66px] rounded-full bg-[#493831] absolute -top-12 left-4" />
                  </div>
                  <div className="absolute right-1 bottom-0 w-[86px] sm:w-[95px] h-[155px] rounded-[50px_50px_12px_12px] bg-[#b9a2d0] rotate-6">
                    <div className="w-[60px] h-[64px] rounded-full bg-[#3e3431] absolute -top-11 left-3.5" />
                  </div>
                </div>
              </div>

              {/* Floating Card 1 */}
              <div className="absolute left-0 top-6 z-20 bg-white px-4 py-3 rounded-[10px] shadow-[0_12px_35px_rgba(36,75,56,0.11)] flex items-start gap-2.5">
                <Heart className="w-5 h-5 text-[#d67c76] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="block text-xs text-[#18372f]">You are not alone</strong>
                  <small className="block text-[10px] text-[#718078]">
                    Find people who get it.
                  </small>
                </div>
              </div>

              {/* Floating Card 2 */}
              <div className="absolute right-0 bottom-6 z-20 bg-white px-4 py-3 rounded-[10px] shadow-[0_12px_35px_rgba(36,75,56,0.11)] flex items-start gap-2.5">
                <Sparkles className="w-5 h-5 text-[#176b53] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="block text-xs text-[#18372f]">Share what helps</strong>
                  <small className="block text-[10px] text-[#718078]">
                    Learn from lived experience.
                  </small>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Four Values Strip */}
        <section
          id="how"
          className="border-b border-[#e5ece7] py-6 px-4 sm:px-6 lg:px-[9%]"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
            {VALUE_PILLARS.map((item) => (
              <div key={item.title} className="border-l-2 border-[#dcebe0] pl-4">
                <strong className="block text-sm font-bold text-[#18372f]">
                  {item.title}
                </strong>
                <small className="block text-[11px] text-[#718078]">
                  {item.subtitle}
                </small>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Explore the Community (Real Communities from API) */}
        <section
          id="conditions"
          className="py-16 md:py-20 px-4 sm:px-6 lg:px-[9%]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53] mb-3">
                  EXPLORE THE COMMUNITY
                </p>
                <h2 className="text-3xl sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#18372f] mb-2">
                  Find people who understand
                </h2>
                <p className="text-sm text-[#718078]">
                  Explore groups by health topic and connect at your own pace.
                </p>
              </div>
              <Link
                href="/communities"
                className="text-[#176b53] hover:underline text-[13px] font-bold shrink-0"
              >
                Browse all topics &rarr;
              </Link>
            </div>

            {communitiesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                <Skeleton className="h-20 rounded-[9px]" />
                <Skeleton className="h-20 rounded-[9px]" />
                <Skeleton className="h-20 rounded-[9px]" />
                <Skeleton className="h-20 rounded-[9px]" />
                <Skeleton className="h-20 rounded-[9px]" />
                <Skeleton className="h-20 rounded-[9px]" />
              </div>
            ) : communitiesError ? (
              <ErrorState message={communitiesError} onRetry={() => fetchCommunities()} />
            ) : communities.length === 0 ? (
              <div className="border border-[#e5ece7] rounded-[9px] p-6 text-sm text-[#718078]">
                No communities are available yet.{' '}
                <Link href="/conditions" className="text-[#176b53] font-semibold hover:underline">
                  Explore conditions &rarr;
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {communities.slice(0, 6).map((comm, idx) => (
                  <Link
                    key={comm.id}
                    href={`/communities/${comm.slug}`}
                    className="group border border-[#e5ece7] rounded-[9px] p-4 sm:p-[18px] flex items-center gap-3.5 text-[#176b53] hover:border-[#a9cbb5] hover:shadow-[0_12px_30px_rgba(36,75,56,0.06)] transition-all"
                  >
                    <span className="text-xl shrink-0" aria-hidden="true">
                      {TOPIC_GLYPHS[idx % TOPIC_GLYPHS.length]}
                    </span>
                    <span className="flex-1 min-w-0 text-[#18372f]">
                      <strong className="block text-[13px] font-bold group-hover:text-[#176b53] truncate">
                        {comm.name}
                      </strong>
                      <small className="block text-[11px] text-[#718078] truncate">
                        {comm._count?.members ?? 0} members &middot; {comm.category}
                      </small>
                    </span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 4. From the Community (Soft Sage Band) */}
        <section
          id="community"
          className="bg-[#f3f7f3] py-16 md:py-20 px-4 sm:px-6 lg:px-[9%]"
        >
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53]">
                FROM THE COMMUNITY
              </p>
              <h2 className="text-3xl sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#18372f]">
                Conversations that make a difference
              </h2>
              <p className="text-sm text-[#718078] leading-relaxed pb-2">
                A welcoming space to ask questions, share what you&apos;ve learned, and encourage one another—with private health tracking kept separate by default.
              </p>
              <Link
                href={user ? '/community/feed' : '/communities'}
                className="inline-block px-5 py-3 rounded-[7px] border border-[#176b53] text-[#176b53] hover:bg-[#176b53] hover:text-white text-[13px] font-bold transition-colors"
              >
                Join the conversation
              </Link>
            </div>

            <div className="lg:col-span-7 grid gap-4">
              {/* Highlight Card 1: Real Community Topics */}
              <div className="bg-white border border-[#e5ece7] rounded-[11px] p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-[#f5ddd3] text-[#a75d48] font-extrabold text-sm grid place-items-center shrink-0">
                    <Users className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="block text-xs text-[#18372f]">
                      Peer Support &amp; Condition Circles
                    </strong>
                    <small className="block text-[11px] text-[#718078]">
                      Moderated discussions &bull; Optional anonymous posting
                    </small>
                  </div>
                </div>
                <p className="text-xs text-[#718078] leading-relaxed">
                  Join condition-focused groups, bookmark helpful discussions, and share personal experiences only when you explicitly choose to publish.
                </p>
                <div className="pt-3 border-t border-[#e5ece7] flex items-center justify-between text-[11px] text-[#176b53] font-semibold">
                  <Link href="/communities" className="hover:underline inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    Browse communities
                  </Link>
                  <Link href="/conditions" className="hover:underline">
                    Condition directory &rarr;
                  </Link>
                </div>
              </div>

              {/* Highlight Card 2: Private Health Journey */}
              <div className="bg-white border border-[#e5ece7] rounded-[11px] p-5 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-[#e9e1f4] text-[#79639b] font-extrabold text-sm grid place-items-center shrink-0">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="block text-xs text-[#18372f]">
                      Private Health Tracking
                    </strong>
                    <small className="block text-[11px] text-[#718078]">
                      Measurements &bull; Medications &bull; Appointments &bull; Journal
                    </small>
                  </div>
                </div>
                <p className="text-xs text-[#718078] leading-relaxed">
                  Keep vitals, symptoms, nutrition, sleep, and medical documents organized privately in your Health Journey—never shared without your consent.
                </p>
                <div className="pt-3 border-t border-[#e5ece7] flex items-center justify-between text-[11px] text-[#176b53] font-semibold">
                  <Link
                    href={user ? '/dashboard' : '/register'}
                    className="hover:underline inline-flex items-center gap-1.5"
                  >
                    {user ? 'Open My Health Dashboard' : 'Create private account'}
                  </Link>
                  <Link href="/treatments" className="hover:underline">
                    Explore treatments &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Dark Green Banner CTA */}
        <section className="px-4 sm:px-6 lg:px-[9%] pt-14 md:pt-16">
          <div className="max-w-7xl mx-auto bg-[#124b3b] text-white rounded-[14px] p-7 sm:px-12 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#b8d9c4]">
                YOUR JOURNEY MATTERS
              </p>
              <h2 className="text-2xl sm:text-[34px] font-extrabold leading-[1.15] tracking-[-0.02em]">
                There is a place for you here.
              </h2>
              <p className="text-[13px] text-[#d1e2d8] leading-relaxed">
                Join a thoughtful community built around listening, learning, and supporting each other.
              </p>
            </div>
            <Link
              href={user ? '/dashboard' : '/register'}
              className="inline-block bg-white text-[#124b3b] hover:bg-[#f3f7f3] px-5 py-3.5 rounded-[7px] text-[13px] font-bold whitespace-nowrap transition-colors shrink-0"
            >
              {user ? 'Open your dashboard' : 'Create your free account'} &rarr;
            </Link>
          </div>
        </section>

        {/* 6. Explore Health Resources (Real Articles from API) */}
        <section
          id="resources"
          className="py-16 md:py-20 px-4 sm:px-6 lg:px-[9%]"
        >
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[1.7px] text-[#176b53] mb-3">
                  LEARN AT YOUR OWN PACE
                </p>
                <h2 className="text-3xl sm:text-[38px] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#18372f] mb-2">
                  Explore health resources
                </h2>
                <p className="text-sm text-[#718078]">
                  Helpful starting points for informed conversations with your care team.
                </p>
              </div>
              <Link
                href="/health"
                className="text-[#176b53] hover:underline text-[13px] font-bold shrink-0"
              >
                Visit resource library &rarr;
              </Link>
            </div>

            {articlesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-64 rounded-[10px]" />
                <Skeleton className="h-64 rounded-[10px]" />
                <Skeleton className="h-64 rounded-[10px]" />
              </div>
            ) : articlesError ? (
              <ErrorState message={articlesError} onRetry={() => fetchArticles()} />
            ) : articles.length === 0 ? (
              <div className="border border-[#e5ece7] rounded-[10px] p-6 text-sm text-[#718078] flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[#176b53]" aria-hidden="true" />
                <span>Published health articles will appear here soon.</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {articles.slice(0, 3).map((article, idx) => {
                  const artStyles = [
                    { bg: 'bg-[#e8f0e7]', text: 'text-[#6e9c76]', glyph: '✳' },
                    { bg: 'bg-[#f7eedc]', text: 'text-[#c69a4b]', glyph: '☼' },
                    { bg: 'bg-[#e8edf4]', text: 'text-[#7893b0]', glyph: '≈' },
                  ][idx % 3];

                  return (
                    <article
                      key={article.id}
                      className="border border-[#e5ece7] rounded-[10px] overflow-hidden pb-5 flex flex-col justify-between bg-white"
                    >
                      <div>
                        <div
                          className={`h-[135px] ${artStyles.bg} ${artStyles.text} grid place-items-center text-6xl select-none`}
                          aria-hidden="true"
                        >
                          {artStyles.glyph}
                        </div>
                        <div className="px-4 pt-4 space-y-2">
                          <small className="block text-[#176b53] text-[10px] font-extrabold uppercase tracking-wider">
                            {article.category?.name || 'WELLBEING'}
                          </small>
                          <h3 className="text-[16px] font-bold leading-snug text-[#18372f] min-h-[44px] line-clamp-2">
                            {article.title}
                          </h3>
                        </div>
                      </div>
                      <div className="px-4 pt-3">
                        <Link
                          href={`/health/articles/${article.slug}`}
                          className="text-[#176b53] hover:underline text-[13px] font-bold"
                        >
                          Read article &rarr;
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
