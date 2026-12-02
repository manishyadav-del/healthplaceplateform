import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

/**
 * Opt-in similar experience matching based strictly on explicitly selected
 * topics, community memberships, recovery interests, and wellness goals.
 * Never uses private health records or diagnoses.
 */
async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const myPref = await prisma.userCommunityPreference.findUnique({ where: { userId: user.id } });
  if (!myPref?.allowMatching) {
    return NextResponse.json(
      {
        enabled: false,
        matches: [],
        explanation:
          'Similar-experience matching is opt-in and currently disabled. Enable it in Community Settings to connect with peers who share your selected topics.',
      },
      { headers: NO_STORE_HEADERS }
    );
  }

  const [myMemberships, blocks, myFollowing, candidates] = await Promise.all([
    prisma.communityMember.findMany({ where: { userId: user.id }, select: { communityId: true } }),
    prisma.userBlock.findMany({
      where: { OR: [{ blockerId: user.id }, { blockedId: user.id }] },
      select: { blockerId: true, blockedId: true },
    }),
    prisma.userFollow.findMany({ where: { followerId: user.id }, select: { followingId: true } }),
    prisma.userCommunityPreference.findMany({
      where: { allowMatching: true, userId: { not: user.id } },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
            status: true,
            communityMemberships: { select: { communityId: true, community: { select: { name: true } } } },
          },
        },
      },
      take: 50,
    }),
  ]);

  const blockedSet = new Set(blocks.flatMap((b) => [b.blockerId, b.blockedId]));
  const followingSet = new Set(myFollowing.map((f) => f.followingId));
  const myCommIds = new Set(myMemberships.map((m) => m.communityId));
  const myTopics = new Set(JSON.parse(myPref.selectedTopics || '[]').map((s) => s.toLowerCase()));
  const myRecovery = new Set(JSON.parse(myPref.recoveryInterests || '[]').map((s) => s.toLowerCase()));
  const myGoals = new Set(JSON.parse(myPref.wellnessGoals || '[]').map((s) => s.toLowerCase()));

  const matches = candidates
    .filter((c) => c.user.status === 'ACTIVE' && !blockedSet.has(c.userId))
    .map((c) => {
      const theirTopics = JSON.parse(c.selectedTopics || '[]');
      const theirRecovery = JSON.parse(c.recoveryInterests || '[]');
      const theirGoals = JSON.parse(c.wellnessGoals || '[]');

      const sharedTopics = theirTopics.filter((t) => myTopics.has(t.toLowerCase()));
      const sharedRecovery = theirRecovery.filter((r) => myRecovery.has(r.toLowerCase()));
      const sharedGoals = theirGoals.filter((g) => myGoals.has(g.toLowerCase()));
      const sharedCommunities = c.user.communityMemberships
        .filter((m) => myCommIds.has(m.communityId))
        .map((m) => m.community.name);

      const score =
        sharedTopics.length * 3 +
        sharedCommunities.length * 2 +
        sharedRecovery.length * 2 +
        sharedGoals.length;

      return {
        userId: c.user.id,
        name: c.user.name,
        avatar: c.user.avatar,
        isFollowing: followingSet.has(c.user.id),
        score,
        matchingCriteria: {
          sharedTopics,
          sharedCommunities,
          sharedRecovery,
          sharedGoals,
        },
      };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  return NextResponse.json(
    {
      enabled: true,
      explanation:
        'Matches are computed strictly from your explicitly selected topics, recovery interests, wellness goals, and shared communities — never from private health records.',
      matches,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export const GET = withMonitoring(handleGET, { module: 'community', route: '/api/community/similar' });
