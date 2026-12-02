import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/db';
import { z } from 'zod';
import { logAuditEvent } from '@/lib/audit';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

async function handlePOST(request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rl = checkRateLimit(`auth:forgot:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid email address' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // To prevent account enumeration, return identical response even if email is not found
    if (!user) {
      return NextResponse.json(
        { message: 'If an account exists with this email, password reset instructions have been generated.' },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Invalidate any existing unused tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    // Generate single-use secure token valid for 1 hour
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
        used: false,
      },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'REQUEST_PASSWORD_RESET',
      entityType: 'User',
      entityId: user.id,
      details: { email: user.email },
    });

    // Never expose resetToken or resetLink in HTTP response
    return NextResponse.json(
      { message: 'If an account exists with this email, password reset instructions have been generated.' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Forgot password error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to process password reset request' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const POST = withMonitoring(handlePOST, { module: 'auth', route: '/api/auth/forgot-password' });
