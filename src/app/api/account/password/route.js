import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { changePasswordSchema } from '@/lib/validations';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';
import { logAuditEvent } from '@/lib/audit';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const rl = checkRateLimit(`account:password:${user.id}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json().catch(() => ({}));
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid password input' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { id: true, passwordHash: true },
    });

    if (!dbUser) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const samePassword = await bcrypt.compare(newPassword, dbUser.passwordHash);
    if (samePassword) {
      return NextResponse.json(
        { error: 'New password must be different from your current password' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'CHANGE_PASSWORD',
      entityType: 'User',
      entityId: user.id,
    });

    return NextResponse.json(
      { message: 'Password updated successfully.' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Password change error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to update password' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const POST = withMonitoring(handlePOST, { module: 'account', route: '/api/account/password' });
