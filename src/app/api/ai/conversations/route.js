import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { ALLOWED_PERSONAL_CATEGORIES } from '@/lib/ai/personalContext';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const createConversationSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  consentedCategories: z.array(z.enum(ALLOWED_PERSONAL_CATEGORIES)).optional().default([]),
});

async function handleGET(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get('page') || 1));
  const limit = Math.min(30, Math.max(1, Number(searchParams.get('limit') || 15)));
  const skip = (page - 1) * limit;

  const [conversations, total] = await Promise.all([
    prisma.aiConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
      select: {
        id: true,
        title: true,
        consentedCategories: true,
        consentUpdatedAt: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    }),
    prisma.aiConversation.count({ where: { userId: user.id } }),
  ]);

  return NextResponse.json(
    {
      conversations: conversations.map((c) => ({
        ...c,
        consentedCategories: JSON.parse(c.consentedCategories || '[]'),
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const rl = checkRateLimit(`ai:conv:create:${user.id}`, 30, 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => ({}));
  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid conversation payload', details: parsed.error.flatten() },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  // Personal context is disabled by default unless explicitly supplied
  const consented = parsed.data.consentedCategories || [];
  const conversation = await prisma.aiConversation.create({
    data: {
      userId: user.id,
      title: parsed.data.title || 'New Health Conversation',
      consentedCategories: JSON.stringify(consented),
      consentUpdatedAt: consented.length > 0 ? new Date() : null,
    },
  });

  return NextResponse.json(
    {
      conversation: {
        ...conversation,
        consentedCategories: consented,
      },
    },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}

export const GET = withMonitoring(handleGET, { module: 'ai', route: '/api/ai/conversations' });
export const POST = withMonitoring(handlePOST, { module: 'ai', route: '/api/ai/conversations' });
