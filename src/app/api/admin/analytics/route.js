import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'CONTENT_ADMIN', 'MODERATOR'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [
      totalUsers,
      totalArticles,
      totalCommunities,
      totalPosts,
      pendingReports,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.healthArticle.count(),
      prisma.community.count(),
      prisma.post.count(),
      prisma.report.count({ where: { status: 'PENDING' } }),
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      analytics: {
        totalUsers,
        totalArticles,
        totalCommunities,
        totalPosts,
        pendingReports,
        recentUsers,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json({ error: 'Failed to retrieve analytics' }, { status: 500 });
  }
}
