import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { syncKnowledgeBase } from '@/lib/ai/knowledge';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (!hasRole(user.role, ['ADMIN'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const [
    totalConversations,
    totalMessages,
    tokenStats,
    feedbackCounts,
    knowledgeChunks,
    reportedFeedback,
  ] = await Promise.all([
    prisma.aiConversation.count(),
    prisma.aiMessage.count(),
    prisma.aiMessage.aggregate({
      _sum: { promptTokens: true, completionTokens: true },
      _avg: { latencyMs: true },
    }),
    prisma.aiFeedback.groupBy({
      by: ['feedbackType'],
      _count: { _all: true },
    }),
    prisma.aiKnowledgeChunk.count({ where: { publicationStatus: 'PUBLISHED' } }),
    prisma.aiFeedback.findMany({
      where: {
        feedbackType: { in: ['INCORRECT_INFO', 'MISSING_SOURCES', 'SAFETY_CONCERN', 'NOT_HELPFUL'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        feedbackType: true,
        comment: true,
        status: true,
        createdAt: true,
        message: {
          select: {
            id: true,
            provider: true,
            usedPersonalContext: true,
            safetyFlagsJson: true,
          },
        },
      },
    }),
  ]);

  return NextResponse.json(
    {
      aiReview: {
        totalConversations,
        totalMessages,
        knowledgeChunks,
        totalPromptTokens: tokenStats._sum.promptTokens || 0,
        totalCompletionTokens: tokenStats._sum.completionTokens || 0,
        avgLatencyMs: Math.round(tokenStats._avg.latencyMs || 0),
        feedbackBreakdown: feedbackCounts.reduce((acc, item) => {
          acc[item.feedbackType] = item._count._all;
          return acc;
        }, {}),
        reportedFeedback,
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (!hasRole(user.role, ['ADMIN'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const body = await request.json().catch(() => ({}));
  if (body?.action === 'syncKnowledgeBase') {
    const res = await syncKnowledgeBase();
    return NextResponse.json({ synced: true, ...res }, { status: 200, headers: NO_STORE_HEADERS });
  }

  if (body?.action === 'resolveFeedback' && body?.feedbackId) {
    const updated = await prisma.aiFeedback.update({
      where: { id: String(body.feedbackId) },
      data: {
        status: 'RESOLVED',
        reviewedBy: user.id,
        reviewedAt: new Date(),
      },
    });
    return NextResponse.json({ feedback: updated }, { status: 200, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400, headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'admin', route: '/api/admin/ai-review' });
export const POST = withMonitoring(handlePOST, { module: 'admin', route: '/api/admin/ai-review' });
