import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { commentSchema } from '@/lib/validations';

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = commentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid comment' },
        { status: 400 }
      );
    }

    const { postId, content, parentId, isAnonymous } = parsed.data;

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, title: true, community: { select: { slug: true } } },
    });

    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: user.id,
        content,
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

export async function DELETE(request) {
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
