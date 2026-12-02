import { NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { captureException } from '@/lib/monitoring/tracker';
import { redactString } from '@/lib/monitoring/redact';

const clientErrorSchema = z.object({
  name: z.string().max(100).optional().default('ClientError'),
  message: z.string().min(1).max(500),
  route: z.string().max(200).optional().default('unknown'),
  stack: z.string().max(2000).optional(),
});

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

export async function POST(request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown';
  const rl = checkRateLimit(`monitoring:client-error:${ip}`, 30, 60 * 1000);
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

  try {
    const body = await request.json();
    const parsed = clientErrorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400, headers: NO_STORE_HEADERS });
    }

    const err = new Error(redactString(parsed.data.message));
    err.name = redactString(parsed.data.name);
    if (parsed.data.stack) {
      err.stack = redactString(parsed.data.stack);
    }

    captureException(err, {
      module: 'frontend',
      route: redactString(parsed.data.route),
      event: 'client.runtime_error',
      source: 'client',
    });

    return NextResponse.json({ recorded: true }, { status: 202, headers: NO_STORE_HEADERS });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400, headers: NO_STORE_HEADERS });
  }
}
