import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { promoteWaitlist } from '@/lib/events';

export async function POST(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;

    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id } });
      if (!event || event.status !== 'APPROVED') return { error: 'Event not found', code: 404 };
      if (event.endsAt < new Date()) return { error: 'This event has ended', code: 400 };

      const existing = await tx.eventRegistration.findUnique({
        where: { eventId_userId: { eventId: id, userId: user.id } },
      });
      if (existing && existing.status !== 'CANCELLED') return { status: existing.status };

      const taken = await tx.eventRegistration.count({ where: { eventId: id, status: 'REGISTERED' } });
      const status = event.capacity != null && taken >= event.capacity ? 'WAITLISTED' : 'REGISTERED';

      await tx.eventRegistration.upsert({
        where: { eventId_userId: { eventId: id, userId: user.id } },
        update: { status, createdAt: new Date() },
        create: { eventId: id, userId: user.id, status },
      });
      return { status };
    });

    if (result.error) return NextResponse.json({ error: result.error }, { status: result.code });
    return NextResponse.json({ status: result.status });
  } catch (error) {
    console.error('Event register error:', error);
    return NextResponse.json({ error: 'Failed to register' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;

    await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id } });
      if (!event) return;
      await tx.eventRegistration.updateMany({
        where: { eventId: id, userId: user.id, status: { not: 'CANCELLED' } },
        data: { status: 'CANCELLED' },
      });
      await promoteWaitlist(tx, event);
    });

    return NextResponse.json({ status: null });
  } catch (error) {
    console.error('Event unregister error:', error);
    return NextResponse.json({ error: 'Failed to cancel registration' }, { status: 500 });
  }
}
