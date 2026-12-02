import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { slug } = await params;
    const article = await prisma.healthArticle.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const existing = await prisma.articleBookmark.findUnique({
      where: {
        userId_articleId: {
          userId: user.id,
          articleId: article.id,
        },
      },
    });

    if (existing) {
      await prisma.articleBookmark.delete({
        where: { id: existing.id },
      });
      return NextResponse.json({ bookmarked: false, message: 'Bookmark removed' });
    } else {
      await prisma.articleBookmark.create({
        data: {
          userId: user.id,
          articleId: article.id,
        },
      });
      return NextResponse.json({ bookmarked: true, message: 'Article saved to bookmarks' });
    }
  } catch (error) {
    console.error('Bookmark error:', error);
    return NextResponse.json({ error: 'Failed to toggle bookmark' }, { status: 500 });
  }
}
