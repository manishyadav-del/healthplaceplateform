import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { realtime } from '@/lib/socket';
import { withMonitoring } from '@/lib/monitoring/instrument';
import { sanitizePlainText } from '@/lib/community/safety';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const msgSchema = z.object({ content: z.string().min(1).max(2000) });

async function handleGET(request, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { conversationId } = await params;
  const member = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
  });

  if (!member) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: 100,
    include: { sender: { select: { id: true, name: true, avatar: true } } },
  });

  await prisma.conversationParticipant.update({
    where: { id: member.id },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({ messages }, { headers: NO_STORE_HEADERS });
}

async function handlePOST(request, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { conversationId } = await params;
  const participants = await prisma.conversationParticipant.findMany({
    where: { conversationId },
  });

  const isMember = participants.some((p) => p.userId === user.id);
  if (!isMember) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  const otherIds = participants.filter((p) => p.userId !== user.id).map((p) => p.userId);
  if (otherIds.length > 0) {
    const block = await prisma.userBlock.findFirst({
      where: {
        OR: [
          { blockerId: user.id, blockedId: { in: otherIds } },
          { blockerId: { in: otherIds }, blockedId: user.id },
        ],
      },
    });
    if (block) {
      return NextResponse.json({ error: 'Messaging blocked between participants' }, { status: 403, headers: NO_STORE_HEADERS });
    }
  }

  const body = await request.json().catch(() => ({}));
  const parsed = msgSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Message content is required' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const cleanContent = sanitizePlainText(parsed.data.content);
  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId: user.id,
      content: cleanContent,
    },
    include: { sender: { select: { id: true, name: true, avatar: true } } },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  for (const recipientId of otherIds) {
    realtime.emitToUser(recipientId, 'new_message', {
      conversationId,
      messageId: message.id,
    });
    const pref = await prisma.userCommunityPreference.findUnique({ where: { userId: recipientId } });
    if (pref?.notifyMessages !== false) {
      await prisma.notification.create({
        data: {
          userId: recipientId,
          title: 'New Direct Message',
          message: `You received a new message from ${user.name}.`,
          type: 'COMMUNITY',
          link: '/community/messages',
        },
      });
    }
  }

  return NextResponse.json({ message }, { status: 201, headers: NO_STORE_HEADERS });
}

async function handlePATCH(request, { params }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const { conversationId } = await params;
  const member = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: user.id } },
  });
  if (!member) {
    return NextResponse.json({ error: 'Conversation not found' }, { status: 404, headers: NO_STORE_HEADERS });
  }

  await prisma.conversationParticipant.update({
    where: { id: member.id },
    data: { lastReadAt: new Date() },
  });

  return NextResponse.json({ read: true }, { headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'messaging', route: '/api/community/messages/[conversationId]' });
export const POST = withMonitoring(handlePOST, { module: 'messaging', route: '/api/community/messages/[conversationId]' });
export const PATCH = withMonitoring(handlePATCH, { module: 'messaging', route: '/api/community/messages/[conversationId]' });
