import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request, { params }) {
  const viewer = await getSessionUser();
  const { id } = await params;
  const decoded = decodeURIComponent(id);

  const targetUser = await prisma.user.findFirst({
    where: {
      status: 'ACTIVE',
      OR: [
        { id: decoded },
        { name: { equals: decoded.replace(/-/g, ' '), mode: 'insensitive' } },
      ],
    },
    select: {
      id: true,
      name: true,
      avatar: true,
      createdAt: true,
      profile: {
        select: {
          bio: true,
          location: true,
          healthInterests: true,
          preferredTopics: true,
          profileVisibility: true,
        },
      },
      communityMemberships: {
        where: { community: { isPrivate: false } },
        select: {
          community: { select: { id: true, name: true, slug: true, category: true } },
        },
        take: 12,
      },
      posts: {
        where: {
          isAnonymous: false,
          visibility: 'PUBLIC',
          moderationStatus: { not: 'REMOVED' },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          title: true,
          postType: true,
          createdAt: true,
          community: { select: { name: true, slug: true } },
        },
      },
      conditions: {
        where: { isPublicOnProfile: true },
        select: {
          condition: {
            select: { id: true, name: true, slug: true, category: true },
          },
        },
      },
      _count: {
        select: {
          followers: true,
          following: true,
        },
      },
    },
  });

  if (!targetUser) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const isSelf = viewer?.id === targetUser.id;
  const visibility = targetUser.profile?.profileVisibility || 'PRIVATE';

  if (!isSelf) {
    if (visibility === 'PRIVATE') {
      return NextResponse.json(
        { error: 'This member profile is private.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }
    if (visibility === 'MEMBERS_ONLY' && !viewer) {
      return NextResponse.json(
        { error: 'Please sign in to view this member profile.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
  }

  let isFollowing = false;
  if (viewer) {
    const block = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: viewer.id, blockedId: targetUser.id },
          { blockerId: targetUser.id, blockedId: viewer.id },
        ],
      },
    });
    if (block) {
      return NextResponse.json({ error: 'Profile unavailable' }, { status: 403, headers: NO_STORE_HEADERS });
    }
    const follow = await prisma.userFollow.findUnique({
      where: { followerId_followingId: { followerId: viewer.id, followingId: targetUser.id } },
    });
    isFollowing = !!follow;
  }

  return NextResponse.json(
    {
      profile: {
        id: targetUser.id,
        name: targetUser.name,
        avatar: targetUser.avatar,
        memberSince: targetUser.createdAt,
        bio: targetUser.profile?.bio || null,
        location: targetUser.profile?.location || null,
        interests: targetUser.profile?.healthInterests
          ? JSON.parse(targetUser.profile.healthInterests)
          : [],
        communities: targetUser.communityMemberships.map((m) => m.community),
        publicPosts: targetUser.posts,
        sharedConditions: targetUser.conditions.map((c) => c.condition),
        followersCount: targetUser._count.followers,
        followingCount: targetUser._count.following,
        profileVisibility: visibility,
        isFollowing,
        isSelf,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}

export const GET = withMonitoring(handleGET, { module: 'profile', route: '/api/users/[id]/profile' });
