'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Search, HeartPulse, ArrowRight, Users, ChevronLeft, ChevronRight } from 'lucide-react';

export default function ConditionsDirectoryPage() {
  const [conditions, setConditions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadConditions = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (category !== 'ALL') params.set('category', category);
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await fetch(`/api/conditions?${params.toString()}`, { signal });
      if (!res.ok) throw new Error('Unable to load health conditions.');
      const d = await res.json();
      setConditions(d.conditions || []);
      setCategories(d.categories || []);
      setPagination(d.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Failed to load conditions.');
      }
    } finally {
      setLoading(false);
    }
  }, [search, category, page]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      loadConditions(controller.signal);
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadConditions]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#124B35] bg-[#E8F5E9] px-3 py-1 rounded-full border border-[#C5E1C8] mb-2">
              Condition Directory
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#17251E]">
              Explore Health Conditions
            </h1>
            <p className="text-sm text-[#5E7066] mt-1 max-w-2xl">
              Find educational resources, related peer communities, and connect with members who have opted to share their experience.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Link href="/dashboard/conditions">
              <Button variant="outline" size="sm" className="rounded-full">
                My Conditions
              </Button>
            </Link>
            <Link href="/communities">
              <Button size="sm" className="rounded-full">
                <Users className="w-3.5 h-3.5" aria-hidden="true" /> Communities
              </Button>
            </Link>
          </div>
        </div>

        {/* Search & Category Filters */}
        <div className="bg-white rounded-xl border border-[#E5ECE7] p-4 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#718078] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search conditions (e.g., Diabetes, Asthma, Migraine)..."
              aria-label="Search health conditions"
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#F7F9F7] border border-[#DCE8E0] rounded-lg text-[#17251E] placeholder-[#718078] focus:outline-none focus:bg-white focus:border-[#124B35]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory('ALL');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                category === 'ALL'
                  ? 'bg-[#124B35] text-white'
                  : 'bg-[#F7F9F7] text-[#5E7066] border border-[#E5ECE7] hover:border-[#124B35]'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  category === cat
                    ? 'bg-[#124B35] text-white'
                    : 'bg-[#F7F9F7] text-[#5E7066] border border-[#E5ECE7] hover:border-[#124B35]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadConditions()} />
        ) : conditions.length === 0 ? (
          <EmptyState
            icon={HeartPulse}
            title="No conditions matched your filter"
            description="Try clearing your search or selecting All Categories."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {conditions.map((cond) => (
                <Link key={cond.id} href={`/conditions/${cond.slug}`} className="group">
                  <Card hover className="h-full rounded-xl">
                    <CardContent className="p-5 flex flex-col justify-between h-full gap-4">
                      <div className="space-y-2">
                        <Badge variant="primary">{cond.category}</Badge>
                        <h2 className="text-base font-bold text-[#17251E] group-hover:text-[#124B35] transition-colors">
                          {cond.name}
                        </h2>
                        <p className="text-xs text-[#5E7066] leading-relaxed line-clamp-3">
                          {cond.description}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#124B35]">
                        View resources &amp; communities <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
                </Button>
                <span className="text-xs text-[#718078]">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
