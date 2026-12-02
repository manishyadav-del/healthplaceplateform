import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { getDashboardAnalyticsData } from '@/lib/services/dashboard';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const analyticsQuerySchema = z.object({
  range: z.enum(['7d', '30d', '90d', 'custom']).default('7d'),
  from: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid from date' }).optional(),
  to: z.string().refine((v) => !Number.isNaN(Date.parse(v)), { message: 'Invalid to date' }).optional(),
  timezone: z.string().max(60).default('UTC'),
});

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`dashboard:analytics:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const parsed = analyticsQuerySchema.safeParse({
      range: searchParams.get('range') || undefined,
      from: searchParams.get('from') || undefined,
      to: searchParams.get('to') || undefined,
      timezone: searchParams.get('timezone') || undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid analytics query parameters' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const data = await getDashboardAnalyticsData(user.id, parsed.data);
    return NextResponse.json(data, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Analytics fetch error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to generate health analytics' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
