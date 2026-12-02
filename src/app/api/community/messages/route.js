import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { sanitizePlainText } from '@/lib/community/safety';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const createConvSchema = z.object({
  participantIds: z.array(z.string().uuid()).min(1).max(10),
  title: z.string().max(80).optional(),
  isGroup: z.boolean().optional(),
});

async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const memberships = await prisma.conversationParticipant.findMany({
    where: { userId: user.id },
    include: {
      conversation: {
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, avatar: true } } },
          },
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: { id: true, content: true, senderId: true, createdAt: true },
          },
        },
      },
    },
    orderBy: { conversation: { updatedAt: 'desc' } },
  });

  const conversations = await Promise.all(
    memberships.map(async (m) => {
      const unreadCount = await prisma.message.count({
        where: {
          conversationId: m.conversationId,
          senderId: { not: user.id },
          createdAt: { gt: m.lastReadAt },
        },
      });
      return {
        id: m.conversation.id,
        title: m.conversation.title,
        isGroup: m.conversation.isGroup,
        participants: m.conversation.participants.map((p) => p.user),
        lastMessage: m.conversation.messages[0] || null,
        unreadCount,
        updatedAt: m.conversation.updatedAt,
      };
    })
  );

  return NextResponse.json({ conversations }, { headers: NO_STORE_HEADERS });
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const body = await request.json().catch(() => ({}));
  const parsed = createConvSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid conversation request' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const others = Array.from(new Set(parsed.data.participantIds)).filter((id) => id !== user.id);
  if (others.length === 0) {
    return NextResponse.json({ error: 'At least one other participant is required' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  // Enforce block checks before creating conversation
  const block = await prisma.userBlock.findFirst({
    where: {
      OR: [
        { blockerId: user.id, blockedId: { in: others } },
        { blockerId: { in: others }, blockedId: user.id },
      ],
    },
  });
  if (block) {
    return NextResponse.json({ error: 'Cannot message a blocked user' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const allIds = [user.id, ...others];
  const isGroup = parsed.data.isGroup ?? others.length > 1;

  const conversation = await prisma.conversation.create({
    data: {
      title: parsed.data.title ? sanitizePlainText(parsed.data.title) : null,
      isGroup,
      participants: {
        create: allIds.map((uid) => ({ userId: uid })),
      },
    },
    include: {
      participants: {
        include: { user: { select: { id: true, name: true, avatar: true } } },
      },
    },
  });

  return NextResponse.json({ conversation }, { status: 201, headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'messaging', route: '/api/community/messages' });
export const POST = withMonitoring(handlePOST, { module: 'messaging', route: '/api/community/messages' });
