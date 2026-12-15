import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const user = await getSessionUser();

    const community = await prisma.community.findUnique({
      where: { slug },
      include: {
        _count: {
          select: { members: true, posts: true },
        },
        members: {
          take: 10,
          include: {
            user: {
              select: { id: true, name: true, avatar: true, role: true },
            },
          },
        },
      },
    });

    const isStaff = user?.role === 'ADMIN' || user?.role === 'MODERATOR';
    if (!community || (!community.isActive && !isStaff)) {
      return NextResponse.json({ error: 'Community not found' }, { status: 404 });
    }

    let isMember = false;
    let memberRole = null;

    if (user) {
      const membership = await prisma.communityMember.findUnique({
        where: {
          communityId_userId: {
            communityId: community.id,
            userId: user.id,
          },
        },
      });
      if (membership) {
        isMember = true;
        memberRole = membership.role;
      }
    }

    return NextResponse.json({
      community: {
        ...community,
        members: community.isPrivate && !isMember ? [] : community.members,
        isMember,
        memberRole,
      },
    });
  } catch (error) {
    console.error('Fetch community error:', error);
    return NextResponse.json({ error: 'Failed to retrieve community' }, { status: 500 });
  }
}
