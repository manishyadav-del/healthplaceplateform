import prisma from './db';

export async function logAuditEvent({
  userId,
  action,
  entityType,
  entityId,
  ipAddress,
  details,
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action,
        entityType,
        entityId: entityId ? String(entityId) : null,
        ipAddress: ipAddress || null,
        details: typeof details === 'object' ? JSON.stringify(details) : details,
      },
    });
  } catch (error) {
    console.error('[AuditLog Error]', error);
  }
}
