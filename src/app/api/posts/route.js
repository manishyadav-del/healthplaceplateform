import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { postSchema } from '@/lib/validations';
import { realtime } from '@/lib/socket';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    const { searchParams } = new URL(request.url);
    const communitySlug = searchParams.get('community');
    const myPosts = searchParams.get('my') === 'true';
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const skip = (page - 1) * limit;

    const where = {};

    if (communitySlug) {
      where.community = { slug: communitySlug };
    }

    if (myPosts && user) {
      where.authorId = user.id;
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
        author: safeAuthor,
        isMine: isAuthor,
        reactionsCount,
        userReaction,
        reactions: undefined, // strip raw array for performance
      };
    });

    return NextResponse.json({
      posts: formatted,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Fetch posts error:', error);
    return NextResponse.json({ error: 'Failed to retrieve posts' }, { status: 500 });
  }
}

export async function POST(request) {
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

    const post = await prisma.post.create({
      data: {
        communityId,
        authorId: user.id,
        title,
        content,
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
