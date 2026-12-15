import prisma from '@/lib/db';

/** Registered / waitlisted counts for a set of events, keyed by event id. */
export async function getEventCounts(eventIds) {
  if (!eventIds.length) return {};
  const rows = await prisma.eventRegistration.groupBy({
    by: ['eventId', 'status'],
    where: { eventId: { in: eventIds }, status: { in: ['REGISTERED', 'WAITLISTED'] } },
    _count: { _all: true },
  });
  const out = {};
  for (const id of eventIds) out[id] = { registered: 0, waitlisted: 0 };
  for (const r of rows) {
    out[r.eventId][r.status === 'REGISTERED' ? 'registered' : 'waitlisted'] = r._count._all;
  }
  return out;
}

export const isStaff = (user) => user?.role === 'ADMIN' || user?.role === 'MODERATOR';
