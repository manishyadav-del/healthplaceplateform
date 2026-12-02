'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import {
  Users,
  MessageSquare,
  ShieldAlert,
  Plus,
  ArrowLeft,
  Clock,
  Heart,
  UserCheck,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDate } from '@/lib/utils';

export default function CommunityDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug;

  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinLoading, setJoinLoading] = useState(false);

  const loadData = async () => {
    if (!slug) return;
    try {
      const [commRes, postRes] = await Promise.all([
        fetch(`/api/communities/${slug}`),
        fetch(`/api/posts?community=${slug}`),
      ]);

      if (commRes.ok) {
        const commData = await commRes.json();
        setCommunity(commData.community);
      }
      if (postRes.ok) {
        const postData = await postRes.json();
        setPosts(postData.posts || []);
      }
    } catch (err) {
      console.error('Community load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [slug]);

  const toggleJoin = async () => {
    if (!community) return;
    setJoinLoading(true);
    try {
      const res = await fetch(`/api/communities/${slug}/join`, {
        method: community.isMember ? 'DELETE' : 'POST',
      });
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (res.ok) {
        loadData();
      }
    } catch (err) {
      console.error('Join error:', err);
    } finally {
      setJoinLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner text="Loading community discussions..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!community) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Back link */}
          <Link
            href="/communities"
            className="inline-flex items-center gap-1.5 text-xs text-teal-600 hover:text-teal-700 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Communities Directory
          </Link>

          {/* Community Header Banner */}
          <div className="p-6 md:p-8 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                  {community.category}
                </span>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {community._count?.members || 0} members
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                {community.name}
              </h1>
              <p className="text-sm md:text-base text-slate-600 leading-relaxed">
                {community.description}
              </p>
            </div>

            <div className="flex flex-row md:flex-col items-center gap-3">
              <Button
                variant={community.isMember ? 'outline' : 'primary'}
                size="md"
                className="w-full md:w-36"
                loading={joinLoading}
                onClick={toggleJoin}
              >
                {community.isMember ? 'Joined Circle ✓' : 'Join Circle'}
              </Button>

              <Link href={`/posts/create?community=${community.id}`} className="w-full md:w-36">
                <Button variant="care" size="md" className="w-full gap-1.5">
                  <Plus className="w-4 h-4" />
                  New Post
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Feed Main Column */}
            <div className="lg:col-span-3 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Community Discussions</h2>
                <span className="text-xs text-slate-500">{posts.length} posts</span>
              </div>

              {posts.length === 0 ? (
                <EmptyState
                  icon={MessageSquare}
                  title="No discussions started yet"
                  description="Be the first to share an observation, ask a question, or post a recovery milestone."
                  actionLabel="Start the First Discussion"
                  onAction={() => router.push(`/posts/create?community=${community.id}`)}
                />
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <Card key={post.id} hover className="p-6">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar
                            src={post.author?.avatar}
                            name={post.author?.name}
                            size="sm"
                          />
                          <div>
                            <span className="text-xs font-semibold text-slate-800 block">
                              {post.author?.name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {formatDate(post.createdAt)}
                            </span>
                          </div>
                        </div>

                        {post.isAnonymous && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                            Anonymous Post
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900 mb-2 hover:text-teal-600 transition">
                        <Link href={`/communities/${slug}/posts/${post.id}`}>
                          {post.title}
                        </Link>
                      </h3>

                      <p className="text-sm text-slate-600 line-clamp-3 leading-relaxed mb-4">
                        {post.content}
                      </p>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1 hover:text-slate-700">
                            <Heart className="w-3.5 h-3.5 text-rose-500" />
                            {post.reactionsCount || 0} reactions
                          </span>
                          <span className="flex items-center gap-1 hover:text-slate-700">
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                            {post._count?.comments || 0} comments
                          </span>
                        </div>

                        <Link
                          href={`/communities/${slug}/posts/${post.id}`}
                          className="font-medium text-teal-600 hover:text-teal-700"
                        >
                          Join Conversation →
                        </Link>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar Column: Rules & Guidelines */}
            <div className="space-y-6">
              {community.rules && (
                <div className="p-5 rounded-xl bg-white border border-slate-200/90 shadow-sm space-y-3">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                    <ShieldAlert className="w-4 h-4 text-teal-600" />
                    <span>Circle Guidelines</span>
                  </div>
                  <div className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                    {community.rules}
                  </div>
                </div>
              )}

              <div className="p-5 rounded-xl bg-teal-50/60 border border-teal-200 text-xs text-teal-900 space-y-2">
                <p className="font-semibold">Safe Community Pledge</p>
                <p className="text-slate-600 leading-relaxed">
                  Never post personal identification numbers or unredacted medical prescription scans on public circles. For sensitive queries, select &quot;Post Anonymously&quot;.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
