import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [auditLogs, moderationActions] = await Promise.all([
      prisma.auditLog.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      }),
      prisma.moderationAction.findMany({
        take: 50,
        orderBy: { createdAt: 'desc' },
        include: {
          moderator: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
    ]);

    return NextResponse.json({ auditLogs, moderationActions });
  } catch (error) {
    console.error('Moderation fetch error:', error);
    return NextResponse.json({ error: 'Failed to retrieve audit records' }, { status: 500 });
  }
}
