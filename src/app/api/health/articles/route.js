import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { articleSchema } from '@/lib/validations';
import { slugify } from '@/lib/utils';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get('category');
    const search = searchParams.get('q');
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const skip = (page - 1) * limit;

    const where = {
      publicationStatus: 'PUBLISHED',
    };

    if (categorySlug) {
      where.category = {
        slug: categorySlug,
      };
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { excerpt: { contains: search, mode: 'insensitive' } },
        { content: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [articles, total] = await Promise.all([
      prisma.healthArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          featuredImage: true,
          readTimeMinutes: true,
          reviewerName: true,
          lastReviewedAt: true,
          createdAt: true,
          category: {
            select: { id: true, name: true, slug: true, icon: true },
          },
          author: {
            select: { id: true, name: true, avatar: true },
          },
          _count: {
            select: { bookmarks: true },
          },
        },
      }),
      prisma.healthArticle.count({ where }),
    ]);

    return NextResponse.json(
      {
        articles,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (error) {
    console.error('Fetch articles error:', error);
    return NextResponse.json({ error: 'Failed to fetch articles' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = articleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid article data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const finalSlug = data.slug ? slugify(data.slug) : slugify(data.title);

    // Check slug uniqueness
    const existing = await prisma.healthArticle.findUnique({
      where: { slug: finalSlug },
    });

    const slug = existing ? `${finalSlug}-${Date.now().toString().slice(-4)}` : finalSlug;

    const article = await prisma.healthArticle.create({
      data: {
        title: data.title,
        slug,
        excerpt: data.excerpt,
        content: data.content,
        featuredImage: data.featuredImage || null,
        categoryId: data.categoryId,
        authorId: user.id,
        reviewerName: data.reviewerName || null,
        references: data.references || null,
        readTimeMinutes: data.readTimeMinutes || 5,
        publicationStatus: data.publicationStatus || 'PUBLISHED',
        lastReviewedAt: new Date(),
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'CREATE_HEALTH_ARTICLE',
      entityType: 'HealthArticle',
      entityId: article.id,
      details: { title: article.title, slug: article.slug },
    });

    return NextResponse.json({ article }, { status: 201 });
  } catch (error) {
    console.error('Create article error:', error);
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 });
  }
}
