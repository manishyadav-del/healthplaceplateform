import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser, hasRole } from '@/lib/auth';
import { logAuditEvent } from '@/lib/audit';

export async function GET(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('q');
    const role = searchParams.get('role');

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (role) {
      where.role = role;
    }

    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            comments: true,
            symptoms: true,
            documents: true,
          },
        },
      },
    });

    return NextResponse.json({ users });
  } catch (error) {
    console.error('Admin users error:', error);
    return NextResponse.json({ error: 'Failed to retrieve users' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const currentUser = await getSessionUser();
    if (!currentUser || !hasRole(currentUser.role, ['ADMIN'])) {
      return NextResponse.json({ error: 'Forbidden: Admins only' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, role, status } = body;

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const dataToUpdate = {};
    if (role && ['USER', 'ADMIN', 'CONTENT_ADMIN', 'MODERATOR'].includes(role)) {
      dataToUpdate.role = role;
    }
    if (status && ['ACTIVE', 'SUSPENDED'].includes(status)) {
      dataToUpdate.status = status;
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    await logAuditEvent({
      userId: currentUser.id,
      action: 'ADMIN_UPDATE_USER',
      entityType: 'User',
      entityId: userId,
      details: dataToUpdate,
    });

    return NextResponse.json({ user: updatedUser, message: 'User updated successfully' });
  } catch (error) {
    console.error('Update user error:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}
