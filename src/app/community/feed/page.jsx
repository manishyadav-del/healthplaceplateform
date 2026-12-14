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
import {
  MessageSquare,
  Heart,
  Bookmark,
  Users,
  Plus,
  Compass,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const FEED_TABS = [
  { id: 'recent', label: 'Recent' },
  { id: 'communities', label: 'My Communities' },
  { id: 'following', label: 'Following' },
  { id: 'trending', label: 'Trending' },
  { id: 'bookmarked', label: 'Bookmarked' },
];

export default function CommunityFeedPage() {
  const [feed, setFeed] = useState('recent');
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [similar, setSimilar] = useState({ enabled: false, matches: [], explanation: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const loadFeed = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const [postsRes, simRes] = await Promise.all([
        fetch(`/api/posts?feed=${feed}&page=${page}&limit=15`, { cache: 'no-store', signal }),
        fetch('/api/community/similar', { cache: 'no-store', signal }),
      ]);

      if (!postsRes.ok) {
        const errBody = await postsRes.json().catch(() => ({}));
        throw new Error(errBody.error || 'Unable to load community feed.');
      }

      const d = await postsRes.json();
      setPosts(d.posts || []);
      setPagination(d.pagination || { page, totalPages: 1, total: (d.posts || []).length });

      if (simRes.ok) {
        const s = await simRes.json();
        setSimilar(s);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Failed to load community discussions.');
      }
    } finally {
      setLoading(false);
    }
  }, [feed, page]);

  useEffect(() => {
    const controller = new AbortController();
    loadFeed(controller.signal);
    return () => controller.abort();
  }, [loadFeed]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#17251E]">
              Community Feed
            </h1>
            <p className="text-sm text-[#718078] mt-0.5">
              Connect with peer discussions, shared experiences, and support circles. Community posts are not medical advice.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/community/create">
              <Button className="rounded-full px-4">
                <Plus className="w-4 h-4" aria-hidden="true" /> New Post
              </Button>
            </Link>
            <Link href="/communities">
              <Button variant="outline" className="rounded-full px-4">
                <Compass className="w-4 h-4" aria-hidden="true" /> Directory
              </Button>
            </Link>
            <Link href="/community/bookmarks">
              <Button variant="outline" className="rounded-full px-4">
                <Bookmark className="w-4 h-4" aria-hidden="true" /> Saved
              </Button>
            </Link>
            <Link href="/community/settings">
              <Button variant="outline" className="rounded-full px-4">
                <Settings className="w-4 h-4" aria-hidden="true" /> Preferences
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#E5ECE7] pb-3">
          {FEED_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setFeed(t.id);
                setPage(1);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                feed === t.id
                  ? 'bg-[#124B35] text-white'
                  : 'bg-white border border-[#E5ECE7] text-[#718078] hover:text-[#124B35] hover:border-[#124B35]/30'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-4">
            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-40 rounded-xl" />
                <Skeleton className="h-40 rounded-xl" />
                <Skeleton className="h-40 rounded-xl" />
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={() => loadFeed()} />
            ) : posts.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No discussions found"
                description="Try switching feed filters, joining more communities, or starting a new conversation."
                action={
                  <Link href="/community/create">
                    <Button size="sm">Create a Post</Button>
                  </Link>
                }
              />
            ) : (
              <>
                {posts.map((post) => (
                  <Card key={post.id} hover className="rounded-xl">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718078]">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/communities/${post.community?.slug}`}
                            className="font-semibold text-[#124B35] hover:underline"
                          >
                            {post.community?.name}
                          </Link>
                          <span aria-hidden="true">•</span>
                          <span>{post.author?.name || 'Member'}</span>
                          <Badge variant="primary" className="text-[10px]">
                            {post.postType}
                          </Badge>
                        </div>
                        <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                      </div>

                      <Link
                        href={`/communities/${post.community?.slug}/posts/${post.id}`}
                        className="block text-base font-bold text-[#17251E] hover:text-[#124B35] transition-colors"
                      >
                        {post.title}
                      </Link>

                      <p className="text-sm text-[#4A5E53] line-clamp-3 leading-relaxed">
                        {post.content}
                      </p>

                      {post.sharedJourney?.items?.length > 0 && (
                        <div className="p-3.5 rounded-xl bg-[#E8F5E9]/60 border border-[#C5E1C8] text-xs space-y-1">
                          <div className="font-semibold text-[#124B35]">
                            Shared Health Journey Snapshot
                          </div>
                          {post.sharedJourney.items.map((item, idx) => (
                            <div key={idx} className="text-[#17251E]">
                              <strong>{item.label}:</strong> {item.summary}
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#F0F5F2] text-xs text-[#718078]">
                        <div className="flex items-center gap-4">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                            {post.reactionsCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                            {post._count?.comments || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            {post._count?.bookmarks || 0}
                          </span>
                        </div>
                        <Link
                          href={`/communities/${post.community?.slug}/posts/${post.id}`}
                          className="font-semibold text-[#124B35] hover:underline"
                        >
                          Read discussion →
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}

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
          </div>

          <aside className="space-y-4">
            <Card className="rounded-xl">
              <CardContent className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#17251E] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#124B35]" aria-hidden="true" />
                  <span>Similar Interests (Opt-In)</span>
                </h2>
                {!similar.enabled ? (
                  <div className="space-y-2.5 text-xs text-[#5E7066]">
                    <p>{similar.explanation || 'Enable opt-in topic matching in Community Settings.'}</p>
                    <Link href="/community/settings" className="inline-block text-[#124B35] font-semibold hover:underline">
                      Manage Matching Preferences →
                    </Link>
                  </div>
                ) : similar.matches?.length === 0 ? (
                  <p className="text-xs text-[#718078]">No matches yet based on your selected topics.</p>
                ) : (
                  <div className="space-y-2.5">
                    {similar.matches.map((m) => (
                      <Link
                        key={m.userId}
                        href={`/profile/${encodeURIComponent(m.id || m.userId)}`}
                        className="block p-3 rounded-lg bg-[#F7F9F7] border border-[#E5ECE7] hover:border-[#124B35]/40 text-xs transition-colors"
                      >
                        <div className="font-semibold text-[#17251E] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#1D7650]" aria-hidden="true" />
                          <span>{m.name}</span>
                        </div>
                        <p className="text-[11px] text-[#718078] mt-1">
                          Shared:{' '}
                          {[
                            ...m.matchingCriteria.sharedTopics,
                            ...m.matchingCriteria.sharedCommunities,
                          ]
                            .slice(0, 3)
                            .join(', ') || 'Community interests'}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}
