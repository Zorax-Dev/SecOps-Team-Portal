import { prisma } from "./db.js";

export interface AuditLogParams {
  actorId?: string | null;
  action: string;
  resource: string;
  resourceId?: string | null;
  ip?: string | null;
  details?: Record<string, unknown> | null;
}

export async function createAuditLog(params: AuditLogParams) {
  try {
    return await prisma.auditLog.create({
      data: {
        actorId: params.actorId || null,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId || null,
        ip: params.ip || null,
        details: params.details ? JSON.stringify(params.details) : null,
      },
    });
  } catch (error) {
    console.error("Failed to write audit log:", error);
  }
}
