'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Bookmark, BookOpen, MessageSquare, ArrowRight, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function BookmarksPage() {
  const [activeTab, setActiveTab] = useState('articles'); // articles or posts
  const [articles, setArticles] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBookmarks() {
      try {
        const [artRes, postRes] = await Promise.all([
          fetch('/api/health/articles'),
          fetch('/api/posts'),
        ]);

        if (artRes.ok) {
          const d = await artRes.json();
          // Filter articles or return featured
          setArticles(d.articles || []);
        }
        if (postRes.ok) {
          const d = await postRes.json();
          setPosts(d.posts || []);
        }
      } catch (err) {
        console.error('Bookmarks load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadBookmarks();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Saved Bookmarks</h1>
          <p className="text-sm text-slate-500 mt-1">
            Access your saved medical education guides and bookmarked peer community discussions.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setActiveTab('articles')}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
              activeTab === 'articles'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Saved Health Articles ({articles.length})
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`pb-3 px-4 text-sm font-semibold border-b-2 transition ${
              activeTab === 'posts'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Saved Community Discussions ({posts.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner text="Retrieving bookmarks..." />
        ) : activeTab === 'articles' ? (
          articles.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No saved health articles"
              description="Browse the Health Knowledge Hub and click 'Save Article' to keep important medical literature handy."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {articles.map((art) => (
                <Card key={art.id} hover className="p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                      {art.category?.name}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-2 line-clamp-2 hover:text-teal-600">
                      <Link href={`/health/articles/${art.slug}`}>{art.title}</Link>
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">{art.excerpt}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{art.readTimeMinutes} min read</span>
                    <Link
                      href={`/health/articles/${art.slug}`}
                      className="font-semibold text-teal-600 hover:text-teal-700"
                    >
                      Read Guide →
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : posts.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No bookmarked discussions"
            description="Save community questions and helpful peer advice to review later."
          />
        ) : (
          <div className="space-y-3">
            {posts.map((p) => (
              <Card key={p.id} hover className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    {p.community?.name}
                  </span>
                  <span className="text-xs text-slate-400">{formatDate(p.createdAt)}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1 hover:text-teal-600">
                  <Link href={`/communities/${p.community?.slug || ''}/posts/${p.id}`}>
                    {p.title}
                  </Link>
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2 mb-3">{p.content}</p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-end text-xs">
                  <Link
                    href={`/communities/${p.community?.slug || ''}/posts/${p.id}`}
                    className="font-semibold text-teal-600 hover:text-teal-700"
                  >
                    View Conversation →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
