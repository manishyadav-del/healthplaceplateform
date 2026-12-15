import { z } from 'zod';
import { isSafeUrl } from '@/lib/community/directory';

export const EVENT_TYPES = {
  WEBINAR: 'Online webinar',
  LIVE_QA: 'Live Q&A',
  SUPPORT_GROUP: 'Support group',
  MEETUP: 'In-person meetup',
};
export const EVENT_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'CANCELLED'];

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || /^https?:\/\//i.test(v), 'Must be an http(s) URL')
  .optional()
  .nullable();

export const eventSchema = z
  .object({
    title: z.string().trim().min(3).max(150),
    description: z.string().trim().min(10).max(4000),
    agenda: z.string().trim().max(3000).optional().nullable(),
    type: z.enum(Object.keys(EVENT_TYPES)),
    startsAt: z.coerce.date(),
    endsAt: z.coerce.date(),
    timezone: z.string().trim().min(1).max(60).default('Asia/Kolkata'),
    capacity: z.number().int().min(1).max(100000).optional().nullable(),
    location: z.string().trim().max(300).optional().nullable(),
    meetingUrl: optionalUrl,
    recordingUrl: optionalUrl,
    resources: z.string().trim().max(3000).optional().nullable(),
    conditionTags: z.string().trim().max(300).optional().nullable(),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine((v) => !v || isSafeUrl(v), 'Invalid image URL')
      .optional()
      .nullable(),
  })
  .refine((d) => d.endsAt > d.startsAt, { message: 'End time must be after start time', path: ['endsAt'] });

/** Event fields safe to show everyone. meetingUrl is only revealed to registered members and staff. */
export function serializeEvent(event, { registered = false, staff = false, registeredCount, waitlistCount } = {}) {
  const { meetingUrl, ...rest } = event;
  return {
    ...rest,
    meetingUrl: registered || staff ? meetingUrl : null,
    hasMeetingUrl: Boolean(meetingUrl),
    registeredCount,
    waitlistCount,
    isFull: event.capacity != null && registeredCount != null && registeredCount >= event.capacity,
  };
}

/** Moves waitlisted members into freed seats, oldest first. */
export async function promoteWaitlist(tx, event) {
  if (event.capacity == null) return;
  const taken = await tx.eventRegistration.count({ where: { eventId: event.id, status: 'REGISTERED' } });
  const free = event.capacity - taken;
  if (free <= 0) return;
  const waiting = await tx.eventRegistration.findMany({
    where: { eventId: event.id, status: 'WAITLISTED' },
    orderBy: { createdAt: 'asc' },
    take: free,
  });
  for (const w of waiting) {
    await tx.eventRegistration.update({ where: { id: w.id }, data: { status: 'REGISTERED' } });
  }
}
