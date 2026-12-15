import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { eventSchema, EVENT_STATUSES } from '@/lib/events';
import { getEventCounts } from '@/lib/eventQueries';
import { logAuditEvent } from '@/lib/audit';

const NO_STORE = { 'Cache-Control': 'no-store' };
const staffUser = async () => {
  const u = await getSessionUser();
  return u && hasRole(u.role, ['ADMIN', 'MODERATOR']) ? u : null;
};

export async function GET(request) {
  try {
    if (!(await staffUser())) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE });
    const status = new URL(request.url).searchParams.get('status');
    const where = EVENT_STATUSES.includes(status) ? { status } : {};
    const events = await prisma.event.findMany({
      where,
      orderBy: { startsAt: 'desc' },
      take: 200,
      include: { host: { select: { id: true, name: true } } },
    });
    const counts = await getEventCounts(events.map((e) => e.id));
    return NextResponse.json(
      { events: events.map((e) => ({ ...e, registeredCount: counts[e.id].registered, waitlistCount: counts[e.id].waitlisted })) },
      { headers: NO_STORE }
    );
  } catch (error) {
    console.error('Admin events GET error:', error);
    return NextResponse.json({ error: 'Failed to load events' }, { status: 500, headers: NO_STORE });
  }
}

// Approve / cancel / edit. Only admins may approve; moderators can edit their own submissions.
export async function PATCH(request) {
  try {
    const user = await staffUser();
    if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE });

    const { id, status, ...fields } = await request.json();
    if (!id) return NextResponse.json({ error: 'Event ID is required' }, { status: 400, headers: NO_STORE });

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404, headers: NO_STORE });
    if (user.role !== 'ADMIN' && existing.hostId !== user.id) {
      return NextResponse.json({ error: 'You can only edit events you host' }, { status: 403, headers: NO_STORE });
    }

    const data = {};
    if (status !== undefined) {
      if (!EVENT_STATUSES.includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400, headers: NO_STORE });
      }
      if (status === 'APPROVED' && user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Only admins can approve events' }, { status: 403, headers: NO_STORE });
      }
      data.status = status;
    }
    if (Object.keys(fields).length) {
      const parsed = eventSchema.safeParse({ ...existing, ...fields });
      if (!parsed.success) {
        const i = parsed.error.errors[0];
        return NextResponse.json({ error: `${i.path.join('.') || 'event'}: ${i.message}` }, { status: 400, headers: NO_STORE });
      }
      const d = parsed.data;
      Object.assign(data, {
        ...d,
        agenda: d.agenda || null, location: d.location || null, meetingUrl: d.meetingUrl || null,
        recordingUrl: d.recordingUrl || null, resources: d.resources || null,
        conditionTags: d.conditionTags || null, imageUrl: d.imageUrl || null,
      });
    }

    const event = await prisma.event.update({ where: { id }, data });
    await logAuditEvent({
      userId: user.id,
      action: status ? `EVENT_${status}` : 'UPDATE_EVENT',
      entityType: 'Event',
      entityId: id,
      details: { title: event.title, status: event.status },
    });
    return NextResponse.json({ event }, { headers: NO_STORE });
  } catch (error) {
    console.error('Admin events PATCH error:', error);
    return NextResponse.json({ error: 'Failed to update event' }, { status: 500, headers: NO_STORE });
  }
}
