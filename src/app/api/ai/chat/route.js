import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { runRagPipeline } from '@/lib/ai/rag';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const chatSchema = z.object({
  conversationId: z.string().uuid(),
  question: z.string().min(2).max(1000),
});

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const rl = checkRateLimit(`ai:chat:${user.id}`, 20, 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => ({}));
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please enter a valid health question (2-1000 characters).' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { conversationId, question } = parsed.data;
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: conversationId, userId: user.id },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  let consentedCategories = [];
  try {
    consentedCategories = JSON.parse(conversation.consentedCategories || '[]');
  } catch {
    consentedCategories = [];
  }

  const result = await runRagPipeline({
    userId: user.id,
    conversationId: conversation.id,
    question,
    consentedCategories,
  });

  return NextResponse.json(result, { status: 201, headers: NO_STORE_HEADERS });
}

export const POST = withMonitoring(handlePOST, { module: 'ai', route: '/api/ai/chat' });
