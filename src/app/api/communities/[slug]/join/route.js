import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const community = await prisma.community.findUnique({
      where: { slug },
      select: { id: true, name: true, isActive: true },
    });

    if (!community || !community.isActive) return NextResponse.json({ error: 'Community not found' }, { status: 404 });

    const existing = await prisma.communityMember.findUnique({
      where: {
        communityId_userId: {
          communityId: community.id,
          userId: user.id,
        },
      },
    });

    if (existing) {
      return NextResponse.json({ message: 'Already a member' }, { status: 200 });
    }

    await prisma.communityMember.create({
      data: {
        communityId: community.id,
        userId: user.id,
        role: 'MEMBER',
      },
    });

    return NextResponse.json({ message: `Joined ${community.name} successfully`, isMember: true }, { status: 200 });
  } catch (error) {
    console.error('Join error:', error);
    return NextResponse.json({ error: 'Failed to join community' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { slug } = await params;
    const community = await prisma.community.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!community) return NextResponse.json({ error: 'Community not found' }, { status: 404 });

    await prisma.communityMember.deleteMany({
      where: {
        communityId: community.id,
        userId: user.id,
      },
    });

    return NextResponse.json({ message: 'Left community', isMember: false }, { status: 200 });
  } catch (error) {
    console.error('Leave error:', error);
    return NextResponse.json({ error: 'Failed to leave community' }, { status: 500 });
  }
}
