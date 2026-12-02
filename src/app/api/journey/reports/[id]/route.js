import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const report = await prisma.healthReport.findFirst({
      where: { id, userId: user.id },
    });

    if (!report) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({ report }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to retrieve report' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const { id } = await params;
    const existing = await prisma.healthReport.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Report not found or unauthorized' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    await prisma.healthReport.delete({ where: { id } });
    return NextResponse.json({ message: 'Report deleted' }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete report' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
