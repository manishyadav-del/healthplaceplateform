import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/db';
import { z } from 'zod';
import { logAuditEvent } from '@/lib/audit';

const forgotPasswordSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
});

export async function POST(request) {
  try {
    const body = await request.json();
    const parsed = forgotPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid email address' },
        { status: 400 }
      );
    }

    const { email } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    // To prevent account enumeration, return success message even if email is not found
    if (!user) {
      return NextResponse.json({
        message: 'If an account exists with this email, password reset instructions have been generated.',
      });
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

    const resetLink = `/reset-password?token=${token}`;

    return NextResponse.json({
      message: 'If an account exists with this email, password reset instructions have been generated.',
      resetToken: token,
      resetLink,
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Failed to process password reset request' },
      { status: 500 }
    );
  }
}
