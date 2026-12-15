export function formatEventTime(event) {
  const opts = { timeZone: event.timezone, dateStyle: 'medium', timeStyle: 'short' };
  try {
    const start = new Date(event.startsAt).toLocaleString('en-IN', opts);
    const end = new Date(event.endsAt).toLocaleTimeString('en-IN', { timeZone: event.timezone, timeStyle: 'short' });
    return `${start} – ${end} (${event.timezone})`;
  } catch {
    return new Date(event.startsAt).toLocaleString();
  }
}
