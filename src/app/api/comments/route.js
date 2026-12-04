import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { commentSchema } from '@/lib/validations';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { validateCommunityContent } from '@/lib/community/safety';
import { withMonitoring } from '@/lib/monitoring/instrument';

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rl = checkRateLimit(`comments:post:${user.id}`, 40, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json();
    const parsed = commentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid comment' },
        { status: 400 }
      );
    }

    const { postId, content, parentId, isAnonymous } = parsed.data;
    const contentCheck = validateCommunityContent(content);
    if (!contentCheck.valid) {
      return NextResponse.json({ error: contentCheck.reason }, { status: 400 });
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: {
        id: true,
        authorId: true,
        title: true,
        communityId: true,
        moderationStatus: true,
        community: { select: { slug: true, isPrivate: true } },
      },
    });

    if (!post || post.moderationStatus === 'REMOVED') {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (post.community?.isPrivate) {
      const member = await prisma.communityMember.findUnique({
        where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      });
      if (!member) {
        return NextResponse.json({ error: 'Membership required to comment' }, { status: 403 });
      }
    }

    const block = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: user.id, blockedId: post.authorId },
          { blockerId: post.authorId, blockedId: user.id },
        ],
      },
    });
    if (block) {
      return NextResponse.json({ error: 'Action blocked by privacy settings' }, { status: 403 });
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: user.id,
        content: contentCheck.clean,
        parentId: parentId || null,
        isAnonymous: !!isAnonymous,
      },
      include: {
        author: {
          select: { id: true, name: true, avatar: true, role: true },
        },
      },
    });

    // Notify post author if someone comments on their post
    if (post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: post.authorId,
          title: 'New Reply on your discussion',
          message: `${isAnonymous ? 'Someone' : user.name} replied to "${post.title.slice(0, 30)}..."`,
          type: 'COMMUNITY',
          link: `/communities/${post.community.slug}/posts/${post.id}`,
        },
      });
    }

    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Create comment error:', error);
    return NextResponse.json({ error: 'Failed to post comment' }, { status: 500 });
  }
}

async function handleDELETE(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get('id');

    if (!commentId) return NextResponse.json({ error: 'Comment ID required' }, { status: 400 });

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
    });

    if (!comment) return NextResponse.json({ error: 'Comment not found' }, { status: 404 });

    const isModerator = hasRole(user.role, ['ADMIN', 'MODERATOR']);
    if (comment.authorId !== user.id && !isModerator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.comment.delete({ where: { id: commentId } });

    return NextResponse.json({ message: 'Comment deleted' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
  }
}

export const POST = withMonitoring(handlePOST, { module: 'comments', route: '/api/comments' });
export const DELETE = withMonitoring(handleDELETE, { module: 'comments', route: '/api/comments' });
