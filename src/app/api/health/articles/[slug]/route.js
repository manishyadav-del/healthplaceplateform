import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { articleSchema } from '@/lib/validations';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    const user = await getSessionUser();

    const article = await prisma.healthArticle.findUnique({
      where: { slug },
      include: {
        category: true,
        author: {
          select: { id: true, name: true, avatar: true, role: true },
        },
        _count: {
          select: { bookmarks: true },
        },
      },
    });

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    // Check if current user has bookmarked this article
    let isBookmarked = false;
    if (user) {
      const bookmark = await prisma.articleBookmark.findUnique({
        where: {
          userId_articleId: {
            userId: user.id,
            articleId: article.id,
          },
        },
      });
      isBookmarked = !!bookmark;
    }

    // Get related articles from same category
    const related = await prisma.healthArticle.findMany({
      where: {
        categoryId: article.categoryId,
        id: { not: article.id },
        publicationStatus: 'PUBLISHED',
      },
      take: 3,
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        featuredImage: true,
        readTimeMinutes: true,
      },
    });

    return NextResponse.json(
      {
        article: {
          ...article,
          isBookmarked,
        },
        related,
      },
      {
        headers: {
          'Cache-Control': user ? 'private, no-store' : 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    console.error('Fetch article by slug error:', error);
    return NextResponse.json({ error: 'Failed to retrieve article' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { slug } = await params;
    const body = await request.json();
    const parsed = articleSchema.partial().safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid update data' },
        { status: 400 }
      );
    }

    const updated = await prisma.healthArticle.update({
      where: { slug },
      data: {
        ...parsed.data,
        lastReviewedAt: new Date(),
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'UPDATE_HEALTH_ARTICLE',
      entityType: 'HealthArticle',
      entityId: updated.id,
      details: { slug: updated.slug },
    });

    return NextResponse.json({ article: updated });
  } catch (error) {
    console.error('Update article error:', error);
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    const { slug } = await params;
    const deleted = await prisma.healthArticle.delete({
      where: { slug },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'DELETE_HEALTH_ARTICLE',
      entityType: 'HealthArticle',
      entityId: deleted.id,
      details: { title: deleted.title },
    });

    return NextResponse.json({ message: 'Article deleted successfully' });
  } catch (error) {
    console.error('Delete article error:', error);
    return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 });
  }
}
