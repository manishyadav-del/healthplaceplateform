import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { eventSchema, serializeEvent, EVENT_TYPES } from '@/lib/events';
import { getEventCounts, isStaff } from '@/lib/eventQueries';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    const sp = new URL(request.url).searchParams;
    const type = sp.get('type');
    const condition = sp.get('condition')?.trim();
    const when = sp.get('when') || 'upcoming'; // upcoming | past
    const mine = sp.get('mine') === 'true';

    if (mine && !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const now = new Date();
    const where = { status: 'APPROVED' };
    if (type && EVENT_TYPES[type]) where.type = type;
    if (condition) where.conditionTags = { contains: condition, mode: 'insensitive' };
    where.endsAt = when === 'past' ? { lt: now } : { gte: now };
    if (mine) where.registrations = { some: { userId: user.id, status: { not: 'CANCELLED' } } };

    const events = await prisma.event.findMany({
      where,
      orderBy: { startsAt: when === 'past' ? 'desc' : 'asc' },
      take: 100,
      include: { host: { select: { id: true, name: true, avatar: true } } },
    });

    const counts = await getEventCounts(events.map((e) => e.id));
    const myRegs = user
      ? await prisma.eventRegistration.findMany({
          where: { userId: user.id, eventId: { in: events.map((e) => e.id) }, status: { not: 'CANCELLED' } },
          select: { eventId: true, status: true },
        })
      : [];
    const myStatus = Object.fromEntries(myRegs.map((r) => [r.eventId, r.status]));

    return NextResponse.json(
      {
        events: events.map((e) => ({
          ...serializeEvent(e, {
            registered: myStatus[e.id] === 'REGISTERED',
            staff: isStaff(user),
            registeredCount: counts[e.id].registered,
            waitlistCount: counts[e.id].waitlisted,
          }),
          myStatus: myStatus[e.id] || null,
        })),
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Events GET error:', error);
    return NextResponse.json({ error: 'Failed to load events' }, { status: 500 });
  }
}

// Hosts (moderators/experts) and admins create events; admin-created events skip approval.
export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!isStaff(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const parsed = eventSchema.safeParse(await request.json());
    if (!parsed.success) {
      const i = parsed.error.errors[0];
      return NextResponse.json({ error: `${i.path.join('.') || 'event'}: ${i.message}` }, { status: 400 });
    }

    const d = parsed.data;
    const event = await prisma.event.create({
      data: {
        ...d,
        agenda: d.agenda || null,
        location: d.location || null,
        meetingUrl: d.meetingUrl || null,
        recordingUrl: d.recordingUrl || null,
        resources: d.resources || null,
        conditionTags: d.conditionTags || null,
        imageUrl: d.imageUrl || null,
        hostId: user.id,
        status: user.role === 'ADMIN' ? 'APPROVED' : 'PENDING',
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'CREATE_EVENT',
      entityType: 'Event',
      entityId: event.id,
      details: { title: event.title, status: event.status },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error('Events POST error:', error);
    return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
  }
}
