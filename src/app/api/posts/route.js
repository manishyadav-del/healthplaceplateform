import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { postSchema } from '@/lib/validations';
import { realtime } from '@/lib/socket';
import {
  POST_TYPES,
  sanitizeSharedJourney,
  validateCommunityContent,
} from '@/lib/community/safety';

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const communitySlug = searchParams.get('community');
    const feed = searchParams.get('feed') || 'recent';
    const postType = searchParams.get('postType');
    const myPosts = searchParams.get('my') === 'true';
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const skip = (page - 1) * limit;

    const where = {
      moderationStatus: { not: 'REMOVED' },
    };

    if (communitySlug) {
      const targetComm = await prisma.community.findUnique({
        where: { slug: communitySlug },
        select: { id: true, isPrivate: true },
      });
      if (targetComm?.isPrivate) {
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        const member = await prisma.communityMember.findUnique({
          where: { communityId_userId: { communityId: targetComm.id, userId: user.id } },
        });
        if (!member) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      where.community = { slug: communitySlug };
    } else {
      where.community = { isPrivate: false };
    }

    if (postType && POST_TYPES.includes(postType)) {
      where.postType = postType;
    }

    if (myPosts && user) {
      where.authorId = user.id;
    }

    if (user) {
      const [blocks, mutes] = await Promise.all([
        prisma.userBlock.findMany({ where: { blockerId: user.id }, select: { blockedId: true } }),
        prisma.communityMute.findMany({ where: { userId: user.id }, select: { communityId: true } }),
      ]);
      const blockedIds = blocks.map((b) => b.blockedId);
      const mutedIds = mutes.map((m) => m.communityId);

      if (blockedIds.length > 0 && !myPosts) {
        where.authorId = { notIn: blockedIds };
      }
      if (mutedIds.length > 0 && !communitySlug) {
        where.communityId = { notIn: mutedIds };
      }

      if (feed === 'following') {
        const following = await prisma.userFollow.findMany({
          where: { followerId: user.id },
          select: { followingId: true },
        });
        const fIds = following.map((f) => f.followingId).filter((id) => !blockedIds.includes(id));
        where.authorId = { in: fIds };
        where.isAnonymous = false;
      } else if (feed === 'bookmarked') {
        where.bookmarks = { some: { userId: user.id } };
      } else if (feed === 'communities') {
        const memberships = await prisma.communityMember.findMany({
          where: { userId: user.id },
          select: { communityId: true },
        });
        where.communityId = { in: memberships.map((m) => m.communityId) };
      }
    }

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        include: {
          community: {
            select: { id: true, name: true, slug: true, category: true, icon: true },
          },
          author: {
            select: { id: true, name: true, avatar: true, role: true },
          },
          reactions: true,
          _count: {
            select: { comments: true, bookmarks: true },
          },
        },
      }),
      prisma.post.count({ where }),
    ]);

    // Format post and protect anonymous author identity
    const formatted = posts.map((post) => {
      const isAuthor = user && user.id === post.authorId;
      const reactionsCount = post.reactions.length;
      const userReaction = user
        ? post.reactions.find((r) => r.userId === user.id)?.type || null
        : null;

      const safeAuthor = post.isAnonymous && !isAuthor
        ? { id: 'anonymous', name: 'Anonymous Member', avatar: null }
        : post.author;

      return {
        ...post,
        sharedJourney: post.sharedJourneyJson ? JSON.parse(post.sharedJourneyJson) : null,
        sharedJourneyJson: undefined,
        authorId: post.isAnonymous && !isAuthor ? null : post.authorId,
        author: safeAuthor,
        isMine: isAuthor,
        reactionsCount,
        engagementScore: reactionsCount + (post._count?.comments || 0) * 2 + (post._count?.bookmarks || 0),
        userReaction,
        reactions: undefined, // strip raw array for performance
      };
    });

    if (feed === 'trending') {
      formatted.sort((a, b) => b.engagementScore - a.engagementScore);
    }

    return NextResponse.json(
      {
        posts: formatted,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
      {
        headers: {
          'Cache-Control': user ? 'private, no-store' : 'public, s-maxage=15, stale-while-revalidate=60',
        },
      }
    );
  } catch (error) {
    console.error('Fetch posts error:', error);
    return NextResponse.json({ error: 'Failed to retrieve posts' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = postSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid post content' },
        { status: 400 }
      );
    }

    const { communityId, title, content, isAnonymous, visibility } = parsed.data;
    const contentCheck = validateCommunityContent(`${title} ${content}`);
    if (!contentCheck.valid) {
      return NextResponse.json({ error: contentCheck.reason }, { status: 400 });
    }

    const community = await prisma.community.findUnique({ where: { id: communityId } });
    if (!community) {
      return NextResponse.json({ error: 'Community not found' }, { status: 404 });
    }

    if (community.isPrivate) {
      const member = await prisma.communityMember.findUnique({
        where: { communityId_userId: { communityId, userId: user.id } },
      });
      if (!member) {
        return NextResponse.json(
          { error: 'You must join this private community before posting.' },
          { status: 403 }
        );
      }
    }

    const postType = POST_TYPES.includes(body.postType) ? body.postType : 'DISCUSSION';
    const sanitizedJourney = sanitizeSharedJourney(body.sharedJourney);

    const post = await prisma.post.create({
      data: {
        communityId,
        authorId: user.id,
        title,
        content,
        postType,
        sharedJourneyJson: sanitizedJourney ? JSON.stringify(sanitizedJourney) : null,
        isAnonymous: !!isAnonymous,
        visibility: visibility || 'PUBLIC',
      },
      include: {
        community: {
          select: { id: true, name: true, slug: true },
        },
        author: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });

    // Realtime notification architecture dispatch
    realtime.emitToCommunity(post.community.slug, 'new_post', {
      postId: post.id,
      title: post.title,
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json({ error: 'Failed to publish post' }, { status: 500 });
  }
}

export const GET = withMonitoring(handleGET, { module: 'posts', route: '/api/posts' });
export const POST = withMonitoring(handlePOST, { module: 'posts', route: '/api/posts' });
