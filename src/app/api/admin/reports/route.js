import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    const where = {};
    if (status) where.status = status;

    const reports = await prisma.report.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    console.error('Fetch reports error:', error);
    return NextResponse.json({ error: 'Failed to retrieve reports' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { reportId, status, resolutionNotes } = body;

    if (!reportId || !['PENDING', 'RESOLVED', 'DISMISSED'].includes(status)) {
      return NextResponse.json({ error: 'Invalid report status or ID' }, { status: 400 });
    }

    const updated = await prisma.report.update({
      where: { id: reportId },
      data: {
        status,
        resolutionNotes: resolutionNotes || null,
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'RESOLVE_REPORT',
      entityType: 'Report',
      entityId: reportId,
      details: { status, resolutionNotes },
    });

    return NextResponse.json({ report: updated, message: 'Report status updated' });
  } catch (error) {
    console.error('Resolve report error:', error);
    return NextResponse.json({ error: 'Failed to update report' }, { status: 500 });
  }
}
