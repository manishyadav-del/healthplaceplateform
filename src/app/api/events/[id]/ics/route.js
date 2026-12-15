import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (t = '') => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

export async function GET(request, { params }) {
  const { id } = await params;
  const user = await getSessionUser();
  const event = await prisma.event.findUnique({ where: { id } });
  if (!event || event.status !== 'APPROVED') return new Response('Not found', { status: 404 });

  // The video link is only included for registered members.
  let link = '';
  if (user && event.meetingUrl) {
    const reg = await prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId: id, userId: user.id } },
    });
    if (reg?.status === 'REGISTERED') link = `\nJoin: ${event.meetingUrl}`;
  }

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HealthHub//Events//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@healthhub`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(event.startsAt)}`,
    `DTEND:${fmt(event.endsAt)}`,
    `SUMMARY:${esc(event.title)}`,
    `DESCRIPTION:${esc(event.description + link)}`,
    event.location ? `LOCATION:${esc(event.location)}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="event-${event.id}.ics"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
