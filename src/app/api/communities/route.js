import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { communitySchema } from '@/lib/validations';
import { slugify } from '@/lib/utils';
import { logAuditEvent } from '@/lib/audit';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q');
    const category = searchParams.get('category');
    const sort = searchParams.get('sort') || 'az';
    const myCommunitiesOnly = searchParams.get('my') === 'true';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const skip = (page - 1) * limit;

    const where = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category && category !== 'ALL') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (myCommunitiesOnly && user) {
      where.members = {
        some: { userId: user.id },
      };
    }

    let orderBy = { name: 'asc' };
    if (sort === 'recent') {
      orderBy = { updatedAt: 'desc' };
    } else if (sort === 'featured') {
      // Admin-controlled ordering: featured first, then manual display order.
      orderBy = [{ isFeatured: 'desc' }, { displayOrder: 'asc' }, { name: 'asc' }];
    }

    const [communities, total] = await Promise.all([
      prisma.community.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          _count: {
            select: { members: true, posts: true },
          },
          members: user
            ? {
                where: { userId: user.id },
                select: { role: true, joinedAt: true },
              }
            : false,
        },
      }),
      prisma.community.count({ where }),
    ]);

    let selectedTopics = [];
    if (sort === 'recommended' && user) {
      // Uses ONLY explicitly selected interests, never private health records
      const pref = await prisma.userCommunityPreference.findUnique({
        where: { userId: user.id },
        select: { selectedTopics: true },
      });
      try {
        selectedTopics = JSON.parse(pref?.selectedTopics || '[]').map((t) => t.toLowerCase());
      } catch {
        selectedTopics = [];
      }
    }

    let formatted = communities.map((c) => {
      const engagementScore = (c._count?.members || 0) * 2 + (c._count?.posts || 0);
      const matchesTopic =
        selectedTopics.length > 0 &&
        selectedTopics.some(
          (t) =>
            c.category.toLowerCase().includes(t) ||
            c.name.toLowerCase().includes(t) ||
            c.description.toLowerCase().includes(t)
        );
      return {
        ...c,
        engagementScore,
        isRecommended: matchesTopic,
        isMember: user ? c.members?.length > 0 : false,
        memberRole: user && c.members?.length > 0 ? c.members[0].role : null,
        members: undefined,
      };
    });

    if (sort === 'popular') {
      formatted = formatted.sort((a, b) => b.engagementScore - a.engagementScore);
    } else if (sort === 'recommended') {
      formatted = formatted.sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended));
    }

    return NextResponse.json(
      {
        communities: formatted,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      {
        headers: {
          'Cache-Control': user ? 'private, no-store' : 'public, s-maxage=30, stale-while-revalidate=120',
        },
      }
    );
  } catch (error) {
    console.error('Fetch communities error:', error);
    return NextResponse.json({ error: 'Failed to retrieve communities' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = communitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid community data' },
        { status: 400 }
      );
    }

    const { name, slug: providedSlug, description, category, rules, icon, isPrivate } = parsed.data;
    const baseSlug = providedSlug ? slugify(providedSlug) : slugify(name);

    const existing = await prisma.community.findUnique({
      where: { slug: baseSlug },
    });

    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const community = await prisma.community.create({
      data: {
        name,
        slug,
        description,
        category,
        rules: rules || null,
        icon: icon || 'Users',
        isPrivate: isPrivate || false,
        members: {
          create: {
            userId: user.id,
            role: 'MODERATOR',
          },
        },
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'CREATE_COMMUNITY',
      entityType: 'Community',
      entityId: community.id,
      details: { name: community.name, slug: community.slug },
    });

    return NextResponse.json({ community }, { status: 201 });
  } catch (error) {
    console.error('Create community error:', error);
    return NextResponse.json({ error: 'Failed to create community' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'communities', route: '/api/communities' });
export const POST = withMonitoring(handlePOST, { module: 'communities', route: '/api/communities' });
