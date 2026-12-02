import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { ALLOWED_PERSONAL_CATEGORIES } from '@/lib/ai/personalContext';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const updateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  consentedCategories: z.array(z.enum(ALLOWED_PERSONAL_CATEGORIES)).optional(),
});

async function handleGET(request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { id } = await params;
  const conversation = await prisma.aiConversation.findFirst({
    where: { id, userId: user.id },
    include: {
      messages: {
        orderBy: { createdAt: 'asc' },
        take: 100,
      },
    },
  });

  if (!conversation) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json(
    {
      conversation: {
        ...conversation,
        consentedCategories: JSON.parse(conversation.consentedCategories || '[]'),
        messages: conversation.messages.map((m) => ({
          ...m,
          citations: JSON.parse(m.citationsJson || '[]'),
          contextCategories: JSON.parse(m.contextCategoriesJson || '[]'),
          safetyFlags: JSON.parse(m.safetyFlagsJson || '[]'),
        })),
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

async function handlePATCH(request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { id } = await params;
  const existing = await prisma.aiConversation.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid update payload' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const updateData = {};
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.consentedCategories !== undefined) {
    updateData.consentedCategories = JSON.stringify(parsed.data.consentedCategories);
    updateData.consentUpdatedAt = new Date();
  }

  const updated = await prisma.aiConversation.update({
    where: { id },
    data: updateData,
  });

  return NextResponse.json(
    {
      conversation: {
        ...updated,
        consentedCategories: JSON.parse(updated.consentedCategories || '[]'),
      },
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}

async function handleDELETE(request, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { id } = await params;
  const existing = await prisma.aiConversation.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  await prisma.aiConversation.delete({ where: { id } });
  return NextResponse.json({ deleted: true }, { status: 200, headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'ai', route: '/api/ai/conversations/[id]' });
export const PATCH = withMonitoring(handlePATCH, { module: 'ai', route: '/api/ai/conversations/[id]' });
export const DELETE = withMonitoring(handleDELETE, { module: 'ai', route: '/api/ai/conversations/[id]' });
