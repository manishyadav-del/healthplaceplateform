import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { getSessionUser, clearSessionCookie } from '@/lib/auth';
import { deleteAccountSchema } from '@/lib/validations';
import { storage } from '@/lib/storage';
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

    const rl = checkRateLimit(`account:delete:${user.id}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json().catch(() => ({}));
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Explicit confirmation is required' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        passwordHash: true,
        documents: { select: { fileUrl: true } },
      },
    });

    if (!dbUser) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404, headers: NO_STORE_HEADERS });
    }

    const valid = await bcrypt.compare(parsed.data.password, dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Password verification failed' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    // Delete private vault files before removing DB records
    for (const doc of dbUser.documents || []) {
      const filename = doc.fileUrl.replace('/uploads/', '');
      await storage.deleteFile(filename);
    }

    await logAuditEvent({
      userId: user.id,
      action: 'DELETE_ACCOUNT',
      entityType: 'User',
      entityId: user.id,
      details: { documentsCleaned: dbUser.documents?.length || 0 },
    });

    await prisma.user.delete({ where: { id: user.id } });
    await clearSessionCookie();

    return NextResponse.json(
      { deleted: true, message: 'Your account and private records have been deleted.' },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Account deletion error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to delete account' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const POST = withMonitoring(handlePOST, { module: 'account', route: '/api/account/delete' });
