'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useToast } from '@/components/ui/Toast';
import {
  ArrowLeft,
  Plus,
  Check,
  Users,
  BookOpen,
  Lock,
  ArrowRight,
  Clock,
} from 'lucide-react';

export default function ConditionDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { addToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  const loadDetail = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/conditions/${encodeURIComponent(slug)}`, {
        cache: 'no-store',
        signal,
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Condition not found');
      setData(d);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Unable to load condition details.');
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    const controller = new AbortController();
    loadDetail(controller.signal);
    return () => controller.abort();
  }, [loadDetail]);

  const handleAddCondition = async () => {
    if (!data?.condition || adding) return;
    setAdding(true);
    try {
      const res = await fetch('/api/journey/conditions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conditionId: data.condition.id }),
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      const d = await res.json();
      if (!res.ok) {
        addToast(d.error || 'Could not add condition', 'error');
        return;
      }
      addToast('Added to My Health (private by default)');
      loadDetail();
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <Link
          href="/conditions"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124B35] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Conditions Directory
        </Link>

        {loading ? (
          <PageSkeleton />
        ) : error || !data?.condition ? (
          <ErrorState message={error} onRetry={() => loadDetail()} />
        ) : (
          <>
            {/* Header Card */}
            <Card className="rounded-2xl">
              <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2.5 max-w-2xl">
                  <Badge variant="primary">{data.condition.category}</Badge>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#17251E]">
                    {data.condition.name}
                  </h1>
                  <p className="text-sm text-[#5E7066] leading-relaxed">
                    {data.condition.description}
                  </p>
                </div>

                <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
                  {data.myCondition ? (
                    <>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F5E9] text-[#124B35] text-xs font-semibold">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        In My Health ({data.myCondition.isPublicOnProfile ? 'Shared on Profile' : 'Private'})
                      </div>
                      <Link href="/dashboard/conditions" className="text-xs font-semibold text-[#124B35] hover:underline">
                        Manage sharing &amp; details →
                      </Link>
                    </>
                  ) : (
                    <>
                      <Button onClick={handleAddCondition} disabled={adding} className="rounded-full px-5">
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        {adding ? 'Adding...' : 'Add to My Health'}
                      </Button>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#718078]">
                        <Lock className="w-3 h-3" aria-hidden="true" /> Saved privately by default
                      </span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Related Communities & Articles */}
              <div className="lg:col-span-7 space-y-6">
                <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Users className="w-4 h-4 text-[#124B35]" aria-hidden="true" />
                      Related Peer Communities
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data.relatedCommunities?.length === 0 ? (
                      <p className="text-xs text-[#718078]">No matching public communities found yet.</p>
                    ) : (
                      data.relatedCommunities.map((comm) => (
                        <Link
                          key={comm.id}
                          href={`/communities/${comm.slug}`}
                          className="block p-3.5 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] hover:border-[#124B35]/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#17251E]">{comm.name}</span>
                            <span className="text-[11px] text-[#718078]">
                              {comm._count?.members ?? 0} members
                            </span>
                          </div>
                          <p className="text-xs text-[#5E7066] mt-1 line-clamp-2">{comm.description}</p>
                        </Link>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <BookOpen className="w-4 h-4 text-[#124B35]" aria-hidden="true" />
                      Educational Resources
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {data.relatedArticles?.length === 0 ? (
                      <p className="text-xs text-[#718078]">
                        No condition-specific articles yet.{' '}
                        <Link href="/health" className="text-[#124B35] font-semibold hover:underline">
                          Browse all health articles →
                        </Link>
                      </p>
                    ) : (
                      data.relatedArticles.map((art) => (
                        <Link
                          key={art.id}
                          href={`/health/articles/${art.slug}`}
                          className="block p-3.5 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] hover:border-[#124B35]/40 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#1D7650] font-semibold">
                            <span>{art.category?.name || 'Health Guide'}</span>
                            <span className="inline-flex items-center gap-1 text-[#718078] font-normal">
                              <Clock className="w-3 h-3" aria-hidden="true" /> {art.readTimeMinutes || 5} min
                            </span>
                          </div>
                          <div className="text-sm font-bold text-[#17251E] mt-1">{art.title}</div>
                          {art.excerpt && (
                            <p className="text-xs text-[#5E7066] mt-1 line-clamp-2">{art.excerpt}</p>
                          )}
                        </Link>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right: Opt-In Member Discovery */}
              <div className="lg:col-span-5">
                <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="text-base">People with This Condition (Opt-In)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-xs text-[#5E7066] leading-relaxed">
                      Only members who explicitly opted to display this condition on a visible profile appear here. Private records are never shown.
                    </p>

                    {data.members?.length === 0 ? (
                      <div className="p-4 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] text-xs text-[#718078]">
                        No members have opted in to display this condition yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {data.members.map((m) => (
                          <Link
                            key={m.id}
                            href={`/profile/${encodeURIComponent(m.id)}`}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F9F7] border border-[#E5ECE7] hover:border-[#124B35]/40 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Avatar src={m.avatar} name={m.name} size="sm" />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#17251E] truncate">{m.name}</div>
                                {(m.location || m.bio) && (
                                  <div className="text-[11px] text-[#718078] truncate">
                                    {m.location || m.bio}
                                  </div>
                                )}
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#124B35] shrink-0" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
