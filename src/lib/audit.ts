import { prisma } from "@/lib/prisma";

interface AuditInput {
  companyId: string;
  actorId?: string | null;
  actorLabel?: string;
  action: string;
  entityType?: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}

/** Records a state-changing action (human or AI) for the activity history. */
export async function logAudit(input: AuditInput) {
  await prisma.auditLog.create({
    data: {
      companyId: input.companyId,
      actorId: input.actorId ?? null,
      actorLabel: input.actorLabel ?? "system",
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      metadata: input.metadata as object | undefined,
    },
  });
}
