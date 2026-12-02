import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id: postId } = await params;
    const body = await request.json();
    const type = body.type || 'LIKE'; // LIKE, SUPPORT, HELPFUL, CARE

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, title: true },
    });

    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const existing = await prisma.reaction.findFirst({
      where: {
        userId: user.id,
        postId,
      },
    });

    if (existing) {
      if (existing.type === type) {
        // Remove reaction
        await prisma.reaction.delete({ where: { id: existing.id } });
        return NextResponse.json({ userReaction: null, message: 'Reaction removed' });
      } else {
        // Change reaction type
        const updated = await prisma.reaction.update({
          where: { id: existing.id },
          data: { type },
        });
        return NextResponse.json({ userReaction: updated.type, message: 'Reaction updated' });
      }
    } else {
      // Add reaction
      const created = await prisma.reaction.create({
        data: {
          userId: user.id,
          postId,
          type,
        },
      });

      // Notify post author if not self
      if (post.authorId !== user.id) {
        await prisma.notification.create({
          data: {
            userId: post.authorId,
            title: 'New Reaction to your post',
            message: `${user.name} reacted with ${type.toLowerCase()} to "${post.title.slice(0, 30)}..."`,
            type: 'COMMUNITY',
            link: `/communities/post/${post.id}`,
          },
        });
      }

      return NextResponse.json({ userReaction: created.type, message: 'Reaction added' });
    }
  } catch (error) {
    console.error('Reaction error:', error);
    return NextResponse.json({ error: 'Failed to process reaction' }, { status: 500 });
  }
}
