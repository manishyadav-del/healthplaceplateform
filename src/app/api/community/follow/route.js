import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const followSchema = z.object({ targetUserId: z.string().uuid() });

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const body = await request.json().catch(() => ({}));
  const parsed = followSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid targetUserId' }, { status: 400, headers: NO_STORE_HEADERS });

  const { targetUserId } = parsed.data;
  if (targetUserId === user.id) {
    return NextResponse.json({ error: 'Cannot follow yourself' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const block = await prisma.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: user.id, blockedId: targetUserId },
        { blockerId: targetUserId, blockedId: user.id },
      ],
    },
  });
  if (block) {
    return NextResponse.json({ error: 'Action blocked by user privacy settings' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  await prisma.userFollow.upsert({
    where: { followerId_followingId: { followerId: user.id, followingId: targetUserId } },
    update: {},
    create: { followerId: user.id, followingId: targetUserId },
  });

  const targetPref = await prisma.userCommunityPreference.findUnique({ where: { userId: targetUserId } });
  if (targetPref?.notifyFollowers !== false) {
    await prisma.notification.create({
      data: {
        userId: targetUserId,
        title: 'New Community Follower',
        message: `${user.name} started following your public community posts.`,
        type: 'COMMUNITY',
        link: '/community/feed',
      },
    });
  }

  return NextResponse.json({ following: true }, { status: 201, headers: NO_STORE_HEADERS });
}

async function handleDELETE(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { searchParams } = new URL(request.url);
  const targetUserId = searchParams.get('targetUserId');
  if (!targetUserId) return NextResponse.json({ error: 'targetUserId required' }, { status: 400, headers: NO_STORE_HEADERS });

  await prisma.userFollow.deleteMany({
    where: { followerId: user.id, followingId: targetUserId },
  });

  return NextResponse.json({ following: false }, { headers: NO_STORE_HEADERS });
}

export const POST = withMonitoring(handlePOST, { module: 'community', route: '/api/community/follow' });
export const DELETE = withMonitoring(handleDELETE, { module: 'community', route: '/api/community/follow' });
