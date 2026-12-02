'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Users, Plus, MessageSquare, ArrowRight, Heart } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function MyCommunitiesPage() {
  const [communities, setCommunities] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [commRes, postRes] = await Promise.all([
          fetch('/api/communities?my=true'),
          fetch('/api/posts'),
        ]);

        if (commRes.ok) {
          const cd = await commRes.json();
          setCommunities(cd.communities || []);
        }
        if (postRes.ok) {
          const pd = await postRes.json();
          setPosts(pd.posts || []);
        }
      } catch (err) {
        console.error('My communities load error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              My Joined Health Circles
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Participate in safe topic-based discussions and connect with members sharing similar paths.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/communities">
              <Button variant="outline" size="sm">
                Explore All Circles
              </Button>
            </Link>
            <Link href="/posts/create">
              <Button variant="primary" size="sm" className="gap-1.5">
                <Plus className="w-4 h-4" />
                New Discussion
              </Button>
            </Link>
          </div>
        </div>

        {/* Joined Circles Row */}
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
            Active Memberships ({communities.length})
          </h2>

          {loading ? (
            <LoadingSpinner text="Loading joined circles..." />
          ) : communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="You haven't joined any health circles yet"
              description="Join topic communities to follow discussions and exchange evidence-based recovery strategies."
              actionLabel="Browse Communities"
              onAction={() => (window.location.href = '/communities')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communities.map((comm) => (
                <Card key={comm.id} hover className="p-5 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                      {comm.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mt-2 mb-1">
                      <Link href={`/communities/${comm.slug}`} className="hover:text-teal-600">
                        {comm.name}
                      </Link>
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">
                      {comm.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {comm._count?.posts || 0} discussions
                    </span>
                    <Link
                      href={`/communities/${comm.slug}`}
                      className="font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
                    >
                      Open Circle →
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent Discussions Feed */}
        <div className="space-y-4 pt-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Recent Community Feed
          </h2>

          <div className="space-y-3">
            {posts.slice(0, 5).map((post) => (
              <Card key={post.id} hover className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                    {post.community?.name}
                  </span>
                  <span className="text-xs text-slate-400">{formatDate(post.createdAt)}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1 hover:text-teal-600">
                  <Link href={`/communities/${post.community?.slug || ''}/posts/${post.id}`}>
                    {post.title}
                  </Link>
                </h3>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-3">
                  {post.content}
                </p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-rose-500" />
                      {post.reactionsCount || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                      {post._count?.comments || 0} comments
                    </span>
                  </div>
                  <Link
                    href={`/communities/${post.community?.slug || ''}/posts/${post.id}`}
                    className="font-semibold text-teal-600 hover:text-teal-700"
                  >
                    View Conversation →
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
