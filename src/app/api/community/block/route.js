import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const blockSchema = z.object({ targetUserId: z.string().uuid() });

async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const blocks = await prisma.userBlock.findMany({
    where: { blockerId: user.id },
    include: { blocked: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ blockedUsers: blocks.map((b) => b.blocked) }, { headers: NO_STORE_HEADERS });
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const body = await request.json().catch(() => ({}));
  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid targetUserId' }, { status: 400, headers: NO_STORE_HEADERS });

  const { targetUserId } = parsed.data;
  if (targetUserId === user.id) {
    return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  await prisma.$transaction([
    prisma.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId: user.id, blockedId: targetUserId } },
      update: {},
      create: { blockerId: user.id, blockedId: targetUserId },
    }),
    prisma.userFollow.deleteMany({
      where: {
        OR: [
          { followerId: user.id, followingId: targetUserId },
          { followerId: targetUserId, followingId: user.id },
        ],
      },
    }),
  ]);

  return NextResponse.json({ blocked: true }, { status: 201, headers: NO_STORE_HEADERS });
}

async function handleDELETE(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { searchParams } = new URL(request.url);
  const targetUserId = searchParams.get('targetUserId');
  if (!targetUserId) return NextResponse.json({ error: 'targetUserId required' }, { status: 400, headers: NO_STORE_HEADERS });

  await prisma.userBlock.deleteMany({
    where: { blockerId: user.id, blockedId: targetUserId },
  });

  return NextResponse.json({ blocked: false }, { headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'community', route: '/api/community/block' });
export const POST = withMonitoring(handlePOST, { module: 'community', route: '/api/community/block' });
export const DELETE = withMonitoring(handleDELETE, { module: 'community', route: '/api/community/block' });
