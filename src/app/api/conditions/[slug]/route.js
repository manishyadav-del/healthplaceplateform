import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const viewer = await getSessionUser();
    const headers = {
      'Cache-Control': viewer ? 'private, no-store' : 'public, s-maxage=30, stale-while-revalidate=120',
    };

    const condition = await prisma.condition.findUnique({
      where: { slug },
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        description: true,
      },
    });

    if (!condition) {
      return NextResponse.json({ error: 'Condition not found' }, { status: 404, headers });
    }

    const keyword = condition.name.split(' ')[0];
    const allowedProfileVisibilities = viewer ? ['PUBLIC', 'MEMBERS_ONLY'] : ['PUBLIC'];

    let blockedIds = [];
    if (viewer) {
      const blocks = await prisma.userBlock.findMany({
        where: { OR: [{ blockerId: viewer.id }, { blockedId: viewer.id }] },
        select: { blockerId: true, blockedId: true },
      });
      blockedIds = blocks.flatMap((b) => [b.blockerId, b.blockedId]);
    }

    const [relatedCommunities, relatedArticles, optInMembers, myCondition] = await Promise.all([
      prisma.community.findMany({
        where: {
          isPrivate: false,
          OR: [
            { category: { equals: condition.category, mode: 'insensitive' } },
            { name: { contains: keyword, mode: 'insensitive' } },
            { description: { contains: keyword, mode: 'insensitive' } },
          ],
        },
        take: 4,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          category: true,
          description: true,
          _count: { select: { members: true } },
        },
      }),
      prisma.healthArticle.findMany({
        where: {
          publicationStatus: 'PUBLISHED',
          OR: [
            { title: { contains: keyword, mode: 'insensitive' } },
            { excerpt: { contains: keyword, mode: 'insensitive' } },
            { category: { name: { contains: condition.category.split(' ')[0], mode: 'insensitive' } } },
          ],
        },
        take: 4,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          featuredImage: true,
          readTimeMinutes: true,
          createdAt: true,
          category: { select: { name: true, slug: true } },
        },
      }),
      // Strictly opt-in members who also enabled PUBLIC or MEMBERS_ONLY profile visibility
      prisma.userCondition.findMany({
        where: {
          conditionId: condition.id,
          isPublicOnProfile: true,
          user: {
            status: 'ACTIVE',
            ...(blockedIds.length > 0 ? { id: { notIn: blockedIds } } : {}),
            profile: {
              profileVisibility: { in: allowedProfileVisibilities },
            },
          },
        },
        take: 24,
        orderBy: { updatedAt: 'desc' },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: true,
              profile: {
                select: {
                  bio: true,
                  location: true,
                },
              },
            },
          },
        },
      }),
      viewer
        ? prisma.userCondition.findUnique({
            where: {
              userId_conditionId: { userId: viewer.id, conditionId: condition.id },
            },
            select: {
              id: true,
              diagnosedYear: true,
              status: true,
              isPublicOnProfile: true,
            },
          })
        : Promise.resolve(null),
    ]);

    const members = optInMembers.map((entry) => ({
      id: entry.user.id,
      name: entry.user.name,
      avatar: entry.user.avatar,
      bio: entry.user.profile?.bio || null,
      location: entry.user.profile?.location || null,
    }));

    return NextResponse.json(
      {
        condition,
        relatedCommunities,
        relatedArticles,
        members,
        myCondition,
      },
      { headers }
    );
  } catch (error) {
    console.error('Fetch condition detail error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to load condition details' }, { status: 500 });
  }
}
