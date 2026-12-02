'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { MessageSquare, Heart, Bookmark, Users, Plus, Sparkles } from 'lucide-react';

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
  const [similar, setSimilar] = useState({ enabled: false, matches: [], explanation: '' });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const [postsRes, simRes] = await Promise.all([
        fetch(`/api/posts?feed=${feed}&page=${page}&limit=15`, { cache: 'no-store' }),
        fetch('/api/community/similar', { cache: 'no-store' }),
      ]);
      if (postsRes.ok) {
        const d = await postsRes.json();
        setPosts(d.posts || []);
      }
      if (simRes.ok) {
        const s = await simRes.json();
        setSimilar(s);
      }
    } finally {
      setLoading(false);
    }
  }, [feed, page]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Community Feed</h1>
            <p className="text-sm text-slate-500">
              Ranked strictly by actual community engagement and your selected filters.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/community/create">
              <Button className="flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> New Post
              </Button>
            </Link>
            <Link href="/community/messages">
              <Button variant="outline">Messages</Button>
            </Link>
            <Link href="/community/settings">
              <Button variant="outline">Preferences</Button>
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {FEED_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setFeed(t.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                feed === t.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {loading ? (
              <LoadingSpinner text="Loading community discussions..." />
            ) : posts.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title="No discussions found"
                description="Try switching feed filters or start a new conversation."
              />
            ) : (
              posts.map((post) => (
                <Card key={post.id} className="hover:border-teal-200 transition">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-teal-700">{post.community?.name}</span>
                        <span>•</span>
                        <span>{post.author?.name || 'Member'}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {post.postType}
                        </span>
                      </div>
                      <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                    <Link
                      href={`/communities/${post.community?.slug}/posts/${post.id}`}
                      className="block text-base font-bold text-slate-900 hover:text-teal-700"
                    >
                      {post.title}
                    </Link>
                    <p className="text-sm text-slate-600 line-clamp-3">{post.content}</p>
                    {post.sharedJourney?.items?.length > 0 && (
                      <div className="p-3 rounded-lg bg-teal-50/70 border border-teal-200 text-xs space-y-1">
                        <div className="font-semibold text-teal-800">
                          Explicitly Shared Health Journey Snapshot:
                        </div>
                        {post.sharedJourney.items.map((item, idx) => (
                          <div key={idx} className="text-slate-700">
                            <strong>{item.label}:</strong> {item.summary}
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {post.reactionsCount}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> {post._count?.comments || 0}
                      </span>
                      <span className="flex items-center gap-1">
                        <Bookmark className="w-3.5 h-3.5" /> {post._count?.bookmarks || 0}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  <span>Similar Experiences (Opt-In)</span>
                </h2>
                {!similar.enabled ? (
                  <div className="space-y-2 text-xs text-slate-600">
                    <p>{similar.explanation || 'Enable opt-in matching in Community Settings.'}</p>
                    <Link href="/community/settings" className="text-teal-700 font-semibold hover:underline">
                      Manage Matching Preferences →
                    </Link>
                  </div>
                ) : similar.matches?.length === 0 ? (
                  <p className="text-xs text-slate-500">No matches yet based on your selected topics.</p>
                ) : (
                  <div className="space-y-2.5">
                    {similar.matches.map((m) => (
                      <div key={m.userId} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-teal-600" />
                          <span>{m.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Shared: {[
                            ...m.matchingCriteria.sharedTopics,
                            ...m.matchingCriteria.sharedCommunities,
                          ]
                            .slice(0, 3)
                            .join(', ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
