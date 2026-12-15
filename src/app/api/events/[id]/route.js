import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { serializeEvent } from '@/lib/events';
import { getEventCounts, isStaff } from '@/lib/eventQueries';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const user = await getSessionUser();
    const event = await prisma.event.findUnique({
      where: { id },
      include: { host: { select: { id: true, name: true, avatar: true } } },
    });

    const staff = isStaff(user);
    const isHost = user && event?.hostId === user.id;
    if (!event || (event.status !== 'APPROVED' && !staff && !isHost)) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const counts = (await getEventCounts([id]))[id];
    const reg = user
      ? await prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId: id, userId: user.id } } })
      : null;
    const myStatus = reg && reg.status !== 'CANCELLED' ? reg.status : null;

    return NextResponse.json(
      {
        event: {
          ...serializeEvent(event, {
            registered: myStatus === 'REGISTERED',
            staff,
            registeredCount: counts.registered,
            waitlistCount: counts.waitlisted,
          }),
          myStatus,
        },
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Event GET error:', error);
    return NextResponse.json({ error: 'Failed to load event' }, { status: 500 });
  }
}
