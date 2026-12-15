'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { COMMUNITY_CATEGORIES } from '@/lib/community/safety';
import { CommunityIcon } from '@/components/community/CommunityIcon';
import { DEFAULT_COMMUNITY_PAGE_SETTINGS, formatMemberCount } from '@/lib/community/directory';
import { Users, Search, ChevronRight, Heart, MessageSquare, ThumbsUp } from 'lucide-react';

export default function CommunitiesDirectoryPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [communities, setCommunities] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joiningId, setJoiningId] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_COMMUNITY_PAGE_SETTINGS);

  const fetchCommunities = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (category !== 'ALL') params.set('category', category);
      params.set('sort', 'featured');
      const res = await fetch(`/api/communities?${params.toString()}`, { signal });
      if (!res.ok) throw new Error('Unable to load communities.');
      const d = await res.json();
      setCommunities(d.communities || []);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Failed to load communities.');
      }
    } finally {
      setLoading(false);
    }
  }, [search, category]);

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

  useEffect(() => {
    fetch('/api/community/page-settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings({ ...DEFAULT_COMMUNITY_PAGE_SETTINGS, ...d.settings });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchCommunities(controller.signal);
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fetchCommunities]);

  const handleToggleJoin = async (slug, isMember) => {
    setJoiningId(slug);
    try {
      const res = await fetch(`/api/communities/${slug}/join`, {
        method: isMember ? 'DELETE' : 'POST',
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        fetchCommunities();
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setJoiningId(null);
    }
  };

  const visibleCommunities = showAll ? communities : communities.slice(0, settings.initialVisibleCount);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      {/* Top Hero Band */}
      <section className="bg-gradient-to-b from-[#F2F9F7] via-[#F7FBF9] to-white border-b border-[#E5ECE7]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-[#17251E]">
              {settings.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#44584D] leading-relaxed max-w-md">
              {settings.heroSubtitle}
            </p>
          </div>

          {/* Right Hexagon Network Graphic (or admin-provided hero image) */}
          <div className="md:col-span-6 flex items-center justify-center">
            {settings.heroImageUrl ? (
              <img src={settings.heroImageUrl} alt="" className="max-h-[220px] w-auto object-contain" />
            ) : (
            <div className="relative w-full max-w-[360px] h-[220px] flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute w-[230px] h-[230px] rounded-full border border-dashed border-[#8CC5B8]/60"
              />
              <div
                aria-hidden="true"
                className="absolute w-[155px] h-[155px] rounded-full border border-dashed border-[#8CC5B8]/75"
              />

              {/* Central Hexagon */}
              <div
                className="relative z-10 w-24 h-28 bg-[#1D7650] p-[2.5px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#E8F5E9] flex items-center justify-center text-[#124B35]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Users className="w-9 h-9" aria-hidden="true" />
                </div>
              </div>

              {/* Left Hexagon */}
              <div
                className="absolute left-8 bottom-6 z-20 w-14 h-16 bg-[#124B35] p-[2px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-white flex items-center justify-center text-[#1D7650]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <MessageSquare className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>

              {/* Top-Right Hexagon */}
              <div
                className="absolute right-10 top-4 z-20 w-14 h-16 bg-[#D9534F]/80 p-[2px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-[#FDECEC] flex items-center justify-center text-[#D9534F]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <Heart className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>

              {/* Bottom-Right Hexagon */}
              <div
                className="absolute right-14 bottom-3 z-20 w-12 h-14 bg-[#8CC5B8] p-[2px]"
                style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
              >
                <div
                  className="w-full h-full bg-white flex items-center justify-center text-[#124B35]"
                  style={{ clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)' }}
                >
                  <ThumbsUp className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
            </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="flex-1 py-10 md:py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Search Heading & Input */}
          <div className="text-center space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#17251E]">
              {settings.searchHeading}
            </h2>

            <div className="relative max-w-lg mx-auto">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={settings.searchPlaceholder}
                aria-label={settings.searchHeading}
                className="w-full h-11 pl-4 pr-10 text-sm bg-white border border-[#DCE5DF] rounded-lg shadow-xs text-[#17251E] placeholder-[#8A9A91] focus:outline-none focus:ring-2 focus:ring-[#124B35]/15 focus:border-[#124B35]"
              />
              <Search
                className="w-4 h-4 text-[#718078] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            {/* Category Filter Pills (compact) */}
            {settings.showCategoryFilters && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => setCategory('ALL')}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  category === 'ALL'
                    ? 'bg-[#124B35] text-white'
                    : 'bg-white border border-[#E5ECE7] text-[#44584D] hover:border-[#124B35]/40'
                }`}
              >
                All
              </button>
              {COMMUNITY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    category === cat
                      ? 'bg-[#124B35] text-white'
                      : 'bg-white border border-[#E5ECE7] text-[#44584D] hover:border-[#124B35]/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            )}
          </div>

          {/* 3-Column Community Cards */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => fetchCommunities()} />
          ) : communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No communities found"
              description="Try searching with another keyword or clear your category filter."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearch('');
                setCategory('ALL');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCommunities.map((comm) => {
                return (
                  <div
                    key={comm.id}
                    className="relative bg-white rounded-xl border border-[#E5ECE7] p-6 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
                  >
                    {/* Top-right Chevron */}
                    <Link
                      href={`/communities/${comm.slug}`}
                      aria-label={`Open ${comm.name}`}
                      className="absolute top-4 right-4 p-1 text-[#718078] hover:text-[#124B35] transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>

                    {/* Centered Icon Emblem */}
                    <div className="flex justify-center pt-1">
                      <CommunityIcon community={comm} size={64} />
                    </div>

                    {/* Title, Description & Real Member Count */}
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-[#17251E] leading-snug">
                        <Link
                          href={`/communities/${comm.slug}`}
                          className="hover:text-[#124B35] transition-colors"
                        >
                          {comm.name}
                        </Link>
                      </h3>
                      <p className="text-xs text-[#5E7066] line-clamp-2 leading-relaxed">
                        {comm.description}
                      </p>
                      {settings.showMemberCount && (
                        <p className="text-xs text-[#718078] pt-1">
                          {formatMemberCount(comm._count?.members)} members
                        </p>
                      )}
                    </div>

                    {/* Pill Join / Joined Button */}
                    <div>
                      <button
                        type="button"
                        disabled={joiningId === comm.slug}
                        onClick={() => handleToggleJoin(comm.slug, comm.isMember)}
                        className={`px-4 py-1 rounded-full text-xs font-medium border transition-colors disabled:opacity-60 ${
                          comm.isMember
                            ? 'bg-[#E8F5E9] border-[#1D7650] text-[#124B35]'
                            : 'bg-white border-[#5E7066] text-[#17251E] hover:bg-[#F7F9F7]'
                        }`}
                      >
                        {joiningId === comm.slug
                          ? 'Updating...'
                          : comm.isMember
                          ? settings.joinedLabel
                          : settings.joinLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* View All Communities Link */}
          {!loading && communities.length > settings.initialVisibleCount && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="text-xs sm:text-sm font-semibold text-[#1D7650] hover:text-[#124B35] hover:underline"
              >
                {showAll ? settings.showFewerLabel : settings.viewAllLabel}
              </button>
            </div>
          )}

          {/* Divider + Bottom CTA */}
          <div className="pt-6 border-t border-[#E5ECE7] text-center space-y-4">
            <p className="text-sm sm:text-base text-[#17251E]">
              {settings.ctaText}
            </p>
            <div>
              <Link
                href={user ? settings.ctaMemberButtonHref : settings.ctaButtonHref}
                className="inline-flex items-center justify-center px-7 py-2.5 rounded-full text-sm font-semibold bg-[#124B35] hover:bg-[#0D3827] text-white transition-colors"
              >
                {user ? settings.ctaMemberButtonLabel : settings.ctaButtonLabel}
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
