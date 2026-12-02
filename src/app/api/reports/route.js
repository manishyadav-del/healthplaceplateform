import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { reportSchema } from '@/lib/validations';
import { REPORT_CATEGORIES } from '@/lib/community/safety';
import { withMonitoring } from '@/lib/monitoring/instrument';

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const parsed = reportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid report data' },
        { status: 400 }
      );
    }

    const { targetType, targetId, reason } = parsed.data;
    const category = REPORT_CATEGORIES.includes(body.category) ? body.category : 'OTHER';

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType,
        targetId,
        category,
        reason,
        status: 'PENDING',
      },
    });

    return NextResponse.json(
      { message: 'Report submitted. Our moderation team will review this shortly.', report },
      { status: 201 }
    );
  } catch (error) {
    console.error('Report error:', error);
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 });
  }
}

export const POST = withMonitoring(handlePOST, { module: 'moderation', route: '/api/reports' });
