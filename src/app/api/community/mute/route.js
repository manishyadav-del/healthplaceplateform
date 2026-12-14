import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const muteSchema = z.object({ communityId: z.string().uuid() });

async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const mutes = await prisma.communityMute.findMany({
    where: { userId: user.id },
    include: {
      community: {
        select: { id: true, name: true, slug: true, category: true },
      },
    },
  });

  return NextResponse.json(
    { mutedCommunities: mutes.map((m) => m.community) },
    { headers: NO_STORE_HEADERS }
  );
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const body = await request.json().catch(() => ({}));
  const parsed = muteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid communityId' }, { status: 400, headers: NO_STORE_HEADERS });

  await prisma.communityMute.upsert({
    where: { userId_communityId: { userId: user.id, communityId: parsed.data.communityId } },
    update: {},
    create: { userId: user.id, communityId: parsed.data.communityId },
  });

  return NextResponse.json({ muted: true }, { status: 201, headers: NO_STORE_HEADERS });
}

async function handleDELETE(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { searchParams } = new URL(request.url);
  const communityId = searchParams.get('communityId');
  if (!communityId) return NextResponse.json({ error: 'communityId required' }, { status: 400, headers: NO_STORE_HEADERS });

  await prisma.communityMute.deleteMany({
    where: { userId: user.id, communityId },
  });

  return NextResponse.json({ muted: false }, { headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'community', route: '/api/community/mute' });
export const POST = withMonitoring(handlePOST, { module: 'community', route: '/api/community/mute' });
export const DELETE = withMonitoring(handleDELETE, { module: 'community', route: '/api/community/mute' });
