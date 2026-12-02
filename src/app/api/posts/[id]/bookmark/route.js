import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id: postId } = await params;
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { id: true },
    });

    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

    const existing = await prisma.postBookmark.findUnique({
      where: {
        userId_postId: {
          userId: user.id,
          postId,
        },
      },
    });

    if (existing) {
      await prisma.postBookmark.delete({ where: { id: existing.id } });
      return NextResponse.json({ isBookmarked: false, message: 'Removed from bookmarks' });
    } else {
      await prisma.postBookmark.create({
        data: {
          userId: user.id,
          postId,
        },
      });
      return NextResponse.json({ isBookmarked: true, message: 'Saved to bookmarks' });
    }
  } catch (error) {
    console.error('Bookmark error:', error);
    return NextResponse.json({ error: 'Failed to bookmark post' }, { status: 500 });
  }
}
