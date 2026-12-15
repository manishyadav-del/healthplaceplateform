import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { communityPageSettingSchema } from '@/lib/validations';
import { logAuditEvent } from '@/lib/audit';
import { getCommunityPageSettings } from '@/lib/community/pageSettings';

const NO_STORE = { 'Cache-Control': 'no-store' };

async function getAuthorizedUser() {
  const user = await getSessionUser();
  return user && hasRole(user.role, ['ADMIN', 'MODERATOR']) ? user : null;
}

export async function GET() {
  try {
    if (!(await getAuthorizedUser())) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE });
    }
    return NextResponse.json({ settings: await getCommunityPageSettings() }, { headers: NO_STORE });
  } catch (error) {
    console.error('Admin community page GET error:', error);
    return NextResponse.json({ error: 'Failed to load settings' }, { status: 500, headers: NO_STORE });
  }
}

export async function PUT(request) {
  try {
    const user = await getAuthorizedUser();
    if (!user) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE });
    }

    const parsed = communityPageSettingSchema.safeParse(await request.json());
    if (!parsed.success) {
      const issue = parsed.error.errors[0];
      return NextResponse.json(
        { error: `${issue?.path?.join('.') || 'settings'}: ${issue?.message || 'Invalid value'}` },
        { status: 400, headers: NO_STORE }
      );
    }

    const data = { ...parsed.data, heroImageUrl: parsed.data.heroImageUrl || null };
    await prisma.communityPageSetting.upsert({
      where: { id: 'main' },
      update: data,
      create: { id: 'main', ...data },
    });

    await logAuditEvent({
      userId: user.id,
      action: 'UPDATE_COMMUNITY_PAGE',
      entityType: 'CommunityPageSetting',
      entityId: 'main',
      details: { heroTitle: data.heroTitle },
    });

    return NextResponse.json({ settings: await getCommunityPageSettings() }, { headers: NO_STORE });
  } catch (error) {
    console.error('Admin community page PUT error:', error);
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500, headers: NO_STORE });
  }
}
