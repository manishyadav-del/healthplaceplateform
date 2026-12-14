'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Bookmark, ArrowLeft } from 'lucide-react';

export default function CommunityBookmarksPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookmarks = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/posts?feed=bookmarked', { cache: 'no-store', signal });
      if (!res.ok) throw new Error('Unable to load saved discussions.');
      const d = await res.json();
      setPosts(d.posts || []);
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err.message || 'Failed to load bookmarks.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadBookmarks(controller.signal);
    return () => controller.abort();
  }, [loadBookmarks]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7] text-[#17251E]">
      <Navbar />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-[#17251E] flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-[#124B35]" aria-hidden="true" />
            <span>Bookmarked Discussions</span>
          </h1>
          <Link href="/community/feed">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Community Feed
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 rounded-xl" />
            <Skeleton className="h-28 rounded-xl" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => loadBookmarks()} />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No bookmarked discussions yet"
            description="Save helpful community posts to revisit them here anytime."
            action={
              <Link href="/community/feed">
                <Button size="sm">Browse Community Feed</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-3">
            {posts.map((p) => (
              <Card key={p.id} hover className="rounded-xl">
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#718078]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#124B35]">{p.community?.name}</span>
                      <Badge variant="primary" className="text-[10px]">{p.postType}</Badge>
                    </div>
                    <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                  </div>
                  <Link
                    href={`/communities/${p.community?.slug}/posts/${p.id}`}
                    className="block text-base font-bold text-[#17251E] hover:text-[#124B35]"
                  >
                    {p.title}
                  </Link>
                  <p className="text-xs text-[#5E7066] line-clamp-2">{p.content}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
