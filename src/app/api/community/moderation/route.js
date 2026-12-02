import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { logAuditEvent } from '@/lib/audit';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const actionSchema = z.object({
  reportId: z.string().uuid().optional(),
  actionType: z.enum(['REMOVE_POST', 'REMOVE_COMMENT', 'SUSPEND_USER', 'APPROVE_CONTENT']),
  targetType: z.enum(['POST', 'COMMENT', 'USER']),
  targetId: z.string().uuid(),
  reason: z.string().min(3).max(500),
});

async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  if (!hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const [reports, history] = await Promise.all([
    prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        reporter: { select: { id: true, name: true } },
      },
    }),
    prisma.moderationAction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        moderator: { select: { id: true, name: true, role: true } },
      },
    }),
  ]);

  return NextResponse.json({ reports, history }, { headers: NO_STORE_HEADERS });
}

async function handlePOST(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
  if (!hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid moderation payload' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const { reportId, actionType, targetType, targetId, reason } = parsed.data;

  await prisma.$transaction(async (tx) => {
    if (actionType === 'REMOVE_POST' && targetType === 'POST') {
      await tx.post.update({ where: { id: targetId }, data: { moderationStatus: 'REMOVED' } });
    } else if (actionType === 'REMOVE_COMMENT' && targetType === 'COMMENT') {
      await tx.comment.delete({ where: { id: targetId } });
    } else if (actionType === 'SUSPEND_USER' && targetType === 'USER') {
      await tx.user.update({ where: { id: targetId }, data: { status: 'SUSPENDED' } });
    }

    await tx.moderationAction.create({
      data: {
        moderatorId: user.id,
        actionType,
        targetType,
        targetId,
        reason,
      },
    });

    if (reportId) {
      await tx.report.update({
        where: { id: reportId },
        data: {
          status: actionType === 'APPROVE_CONTENT' ? 'DISMISSED' : 'RESOLVED',
          resolutionNotes: reason,
        },
      });
    }
  });

  await logAuditEvent({
    userId: user.id,
    action: `MODERATION_${actionType}`,
    entityType: targetType,
    entityId: targetId,
    details: { reason },
  });

  return NextResponse.json({ applied: true }, { status: 201, headers: NO_STORE_HEADERS });
}

export const GET = withMonitoring(handleGET, { module: 'moderation', route: '/api/community/moderation' });
export const POST = withMonitoring(handlePOST, { module: 'moderation', route: '/api/community/moderation' });
