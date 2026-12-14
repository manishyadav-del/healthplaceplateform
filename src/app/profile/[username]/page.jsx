'use client';

import React, { useState, useEffect, useCallback } from 'react';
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
import { Users, MessageSquare, UserPlus, UserMinus, ShieldBan } from 'lucide-react';

export default function PublicUserProfilePage() {
  const { username } = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfile = useCallback(async () => {
    setError('');
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(username)}/profile`, {
        cache: 'no-store',
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Profile not found');
      setProfile(d.profile);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  async function toggleFollow() {
    if (!profile) return;
    const method = profile.isFollowing ? 'DELETE' : 'POST';
    const url = profile.isFollowing
      ? `/api/community/follow?targetUserId=${profile.id}`
      : '/api/community/follow';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify({ targetUserId: profile.id }) : undefined,
    });
    if (res.status === 401) {
      router.push('/login');
      return;
    }
    if (res.ok) {
      addToast(profile.isFollowing ? 'Unfollowed user' : 'Following user');
      loadProfile();
    }
  }

  async function handleMessage() {
    if (!profile) return;
    const res = await fetch('/api/community/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participantIds: [profile.id] }),
    });
    if (res.status === 401) {
      router.push('/login');
      return;
    }
    if (res.ok) {
      const d = await res.json();
      router.push(`/messages/${d.conversation.id}`);
    }
  }

  async function handleBlock() {
    if (!profile) return;
    const res = await fetch('/api/community/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetUserId: profile.id }),
    });
    if (res.ok) {
      addToast('User blocked');
      router.push('/communities');
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F7]">
      <Navbar />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading ? (
          <PageSkeleton />
        ) : error || !profile ? (
          <ErrorState message={error} onRetry={loadProfile} />
        ) : (
          <>
            <Card>
              <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar src={profile.avatar} name={profile.name} size="lg" />
                  <div className="space-y-1">
                    <h1 className="text-xl font-bold text-[#17251E]">{profile.name}</h1>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#718078]">
                      {profile.location && <span>{profile.location}</span>}
                      <span>
                        <strong className="text-[#17251E]">{profile.followersCount ?? 0}</strong> Followers
                      </span>
                      <span>
                        <strong className="text-[#17251E]">{profile.followingCount ?? 0}</strong> Following
                      </span>
                      {profile.isSelf && (
                        <Badge variant="neutral">Visibility: {profile.profileVisibility || 'PRIVATE'}</Badge>
                      )}
                    </div>
                    {profile.bio && (
                      <p className="text-xs text-[#17251E] max-w-xl">{profile.bio}</p>
                    )}
                  </div>
                </div>
                {!profile.isSelf && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={toggleFollow}>
                      {profile.isFollowing ? (
                        <>
                          <UserMinus className="w-3.5 h-3.5" /> Unfollow
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" /> Follow
                        </>
                      )}
                    </Button>
                    <Button size="sm" variant="outline" onClick={handleMessage}>
                      <MessageSquare className="w-3.5 h-3.5" /> Message
                    </Button>
                    <Button size="sm" variant="ghost" onClick={handleBlock}>
                      <ShieldBan className="w-3.5 h-3.5" /> Block
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-6">
                <Card>
                  <CardHeader><CardTitle>Shared Conditions</CardTitle></CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    {profile.sharedConditions?.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.sharedConditions.map((cond) => (
                          <Link key={cond.id} href={`/conditions/${cond.slug}`}>
                            <Badge variant="primary" className="hover:bg-[#D1ECD5] cursor-pointer">
                              {cond.name}
                            </Badge>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[#718078]">No health conditions shared publicly.</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle>Interests &amp; Circles</CardTitle></CardHeader>
                  <CardContent className="space-y-3 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {profile.interests?.map((i) => (
                        <Badge key={i} variant="primary">{i}</Badge>
                      ))}
                    </div>
                    <div className="space-y-1.5 pt-2">
                      {profile.communities?.map((c) => (
                        <Link
                          key={c.id}
                          href={`/communities/${c.slug}`}
                          className="flex items-center gap-1.5 font-semibold text-[#124B35] hover:underline"
                        >
                          <Users className="w-3.5 h-3.5" /> {c.name}
                        </Link>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="md:col-span-2">
                <CardHeader><CardTitle>Public Community Posts</CardTitle></CardHeader>
                <CardContent>
                  {profile.publicPosts?.length === 0 ? (
                    <p className="text-xs text-[#718078]">No public posts yet.</p>
                  ) : (
                    <ul className="divide-y divide-[#E5ECE7] text-xs">
                      {profile.publicPosts.map((p) => (
                        <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                          <Link
                            href={`/communities/${p.community.slug}/posts/${p.id}`}
                            className="font-semibold text-[#17251E] hover:text-[#124B35] truncate"
                          >
                            {p.title}
                          </Link>
                          <Badge variant="primary">{p.community.name}</Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
