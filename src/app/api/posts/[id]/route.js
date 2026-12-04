import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { postSchema } from '@/lib/validations';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const user = await getSessionUser();

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        community: true,
        author: {
          select: { id: true, name: true, avatar: true, role: true },
        },
        reactions: true,
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: {
              select: { id: true, name: true, avatar: true, role: true },
            },
            reactions: true,
          },
        },
        _count: {
          select: { bookmarks: true },
        },
      },
    });

    if (!post || post.moderationStatus === 'REMOVED') {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (post.community?.isPrivate) {
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const member = await prisma.communityMember.findUnique({
        where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      });
      if (!member) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
    }

    const isAuthor = user && user.id === post.authorId;
    const safeAuthor = post.isAnonymous && !isAuthor
      ? { id: 'anonymous', name: 'Anonymous Member', avatar: null }
      : post.author;

    // Check user reactions and bookmark
    const userReaction = user
      ? post.reactions.find((r) => r.userId === user.id)?.type || null
      : null;

    let isBookmarked = false;
    if (user) {
      const bookmark = await prisma.postBookmark.findUnique({
        where: {
          userId_postId: {
            userId: user.id,
            postId: post.id,
          },
        },
      });
      isBookmarked = !!bookmark;
    }

    // Format nested comments
    const formattedComments = post.comments.map((comment) => {
      const isCommentAuthor = user && user.id === comment.authorId;
      const safeCommentAuthor = comment.isAnonymous && !isCommentAuthor
        ? { id: 'anonymous', name: 'Anonymous Member', avatar: null }
        : comment.author;

      const commentUserReaction = user
        ? comment.reactions.find((r) => r.userId === user.id)?.type || null
        : null;

      return {
        ...comment,
        authorId: comment.isAnonymous && !isCommentAuthor ? null : comment.authorId,
        author: safeCommentAuthor,
        isMine: isCommentAuthor,
        reactionsCount: comment.reactions.length,
        userReaction: commentUserReaction,
      };
    });

    return NextResponse.json({
      post: {
        ...post,
        authorId: post.isAnonymous && !isAuthor ? null : post.authorId,
        author: safeAuthor,
        isMine: isAuthor,
        reactionsCount: post.reactions.length,
        userReaction,
        isBookmarked,
        comments: formattedComments,
      },
    });
  } catch (error) {
    console.error('Fetch post error:', error);
    return NextResponse.json({ error: 'Failed to retrieve post' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    // Only author or ADMIN can edit
    if (post.authorId !== user.id && !hasRole(user.role, ['ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = postSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid data' },
        { status: 400 }
      );
    }

    const updated = await prisma.post.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ post: updated });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const post = await prisma.post.findUnique({ where: { id } });

    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const isModerator = hasRole(user.role, ['ADMIN', 'MODERATOR']);
    if (post.authorId !== user.id && !isModerator) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.post.delete({ where: { id } });

    if (post.authorId !== user.id) {
      // Log moderation action
      await prisma.moderationAction.create({
        data: {
          moderatorId: user.id,
          actionType: 'REMOVE_POST',
          targetType: 'POST',
          targetId: id,
          reason: 'Removed by moderator',
        },
      });
      await logAuditEvent({
        userId: user.id,
        action: 'MODERATOR_REMOVE_POST',
        entityType: 'Post',
        entityId: id,
        details: { postTitle: post.title },
      });
    }

    return NextResponse.json({ message: 'Post removed successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
