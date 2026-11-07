import type { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';

export type WriteAdminAuditInput = {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  payload?: Prisma.InputJsonValue;
};

export async function writeAdminAuditLog(input: WriteAdminAuditInput): Promise<void> {
  await prisma.adminAuditLog.create({ data: input });
}
