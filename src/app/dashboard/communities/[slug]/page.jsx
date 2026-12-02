'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { ArrowLeft, Users, MessageSquare, Heart, Plus } from 'lucide-react';

export default function DashboardCommunityDetailPage() {
  const { slug } = useParams();
  const [community, setCommunity] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        fetch(`/api/communities/${slug}`, { cache: 'no-store' }),
        fetch(`/api/posts?community=${slug}&limit=20`, { cache: 'no-store' }),
      ]);
      if (!cRes.ok) throw new Error('Community not found');
      const cJson = await cRes.json();
      setCommunity(cJson.community);
      if (pRes.ok) {
        const pJson = await pRes.json();
        setPosts(pJson.posts || []);
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleJoin() {
    const res = await fetch(`/api/communities/${slug}/join`, {
      method: community?.isMember ? 'DELETE' : 'POST',
    });
    if (res.ok) load();
  }

  return (
    <DashboardLayout>
      {loading ? (
        <PageSkeleton />
      ) : error || !community ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/dashboard/communities"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#124B35] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Communities
            </Link>
            <div className="flex items-center gap-2">
              <Button size="sm" variant={community.isMember ? 'outline' : 'primary'} onClick={toggleJoin}>
                {community.isMember ? 'Leave Circle' : 'Join Circle'}
              </Button>
              <Link href="/community/create">
                <Button size="sm" variant="secondary">
                  <Plus className="w-3.5 h-3.5" /> Share Post
                </Button>
              </Link>
            </div>
          </div>

          <Card>
            <CardContent className="p-6 space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="primary">{community.category}</Badge>
                <span className="text-xs text-[#718078] inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> {community._count?.members || 0} members
                </span>
              </div>
              <h1 className="text-2xl font-bold text-[#17251E]">{community.name}</h1>
              <p className="text-sm text-[#718078]">{community.description}</p>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {posts.length === 0 ? (
              <Card><CardContent className="p-6 text-sm text-[#718078]">No discussions in this circle yet.</CardContent></Card>
            ) : (
              posts.map((p) => (
                <Card key={p.id} hover>
                  <CardContent className="p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#718078]">
                      <span>{p.author?.name || 'Anonymous Member'}</span>
                      <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                    </div>
                    <Link
                      href={`/communities/${slug}/posts/${p.id}`}
                      className="block text-base font-bold text-[#17251E] hover:text-[#124B35]"
                    >
                      {p.title}
                    </Link>
                    <p className="text-xs text-[#718078] line-clamp-2">{p.content}</p>
                    <div className="flex items-center gap-4 text-xs text-[#718078] pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5" /> {p.reactionsCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> {p._count?.comments || 0}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
