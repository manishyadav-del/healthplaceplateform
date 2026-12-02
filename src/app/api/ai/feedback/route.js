import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { redactString } from '@/lib/monitoring/redact';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const feedbackSchema = z.object({
  conversationId: z.string().uuid(),
  messageId: z.string().uuid(),
  feedbackType: z.enum([
    'HELPFUL',
    'NOT_HELPFUL',
    'INCORRECT_INFO',
    'MISSING_SOURCES',
    'SAFETY_CONCERN',
  ]),
  comment: z.string().max(400).optional(),
});

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const rl = checkRateLimit(`ai:feedback:${user.id}`, 30, 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  const body = await request.json().catch(() => ({}));
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid feedback payload' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const message = await prisma.aiMessage.findFirst({
    where: {
      id: parsed.data.messageId,
      conversationId: parsed.data.conversationId,
      userId: user.id,
    },
  });

  if (!message) {
    return NextResponse.json({ error: 'Message not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const safeComment = parsed.data.comment ? redactString(parsed.data.comment) : null;

  const feedback = await prisma.aiFeedback.upsert({
    where: {
      messageId_userId: { messageId: message.id, userId: user.id },
    },
    update: {
      feedbackType: parsed.data.feedbackType,
      comment: safeComment,
    },
    create: {
      conversationId: parsed.data.conversationId,
      messageId: message.id,
      userId: user.id,
      feedbackType: parsed.data.feedbackType,
      comment: safeComment,
    },
  });

  return NextResponse.json({ feedback }, { status: 201, headers: NO_STORE_HEADERS });
}

export const POST = withMonitoring(handlePOST, { module: 'ai', route: '/api/ai/feedback' });
