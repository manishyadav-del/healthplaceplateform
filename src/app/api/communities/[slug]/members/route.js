import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

async function handleGET(request, { params }) {
  const user = await getSessionUser();
  const { slug } = await params;

  const community = await prisma.community.findUnique({
    where: { slug },
    select: { id: true, name: true, slug: true, isPrivate: true },
  });
  if (!community) {
    return NextResponse.json({ error: 'Community not found' }, { status: 404 });
  }

  if (community.isPrivate) {
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const isMember = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: community.id, userId: user.id } },
    });
    if (!isMember) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const members = await prisma.communityMember.findMany({
    where: { communityId: community.id },
    orderBy: { joinedAt: 'asc' },
    include: {
      user: { select: { id: true, name: true, avatar: true } },
    },
    take: 100,
  });

  return NextResponse.json({ community, members });
}

export const GET = withMonitoring(handleGET, { module: 'communities', route: '/api/communities/[slug]/members' });
