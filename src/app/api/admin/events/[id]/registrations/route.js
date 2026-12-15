import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';

export async function GET(request, { params }) {
  const user = await getSessionUser();
  if (!user || !hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const { id } = await params;
  // Name and registration status only: no health data or contact details.
  const registrations = await prisma.eventRegistration.findMany({
    where: { eventId: id, status: { not: 'CANCELLED' } },
    orderBy: { createdAt: 'asc' },
    select: { id: true, status: true, createdAt: true, user: { select: { id: true, name: true } } },
  });
  return NextResponse.json({ registrations }, { headers: { 'Cache-Control': 'no-store' } });
}
