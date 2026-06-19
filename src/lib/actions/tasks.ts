"use server";

import { revalidatePath } from "next/cache";
import { TaskStatus } from "@prisma/client";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

export async function updateTaskStatus(taskId: string, status: TaskStatus) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "task.write");

  await prisma.task.updateMany({
    where: { id: taskId, companyId: ctx.companyId },
    data: { status },
  });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "task.status_changed",
    entityType: "Task",
    entityId: taskId,
    metadata: { status },
  });
  revalidatePath("/app/tasks");
}

export async function createTask(formData: FormData) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "task.write");

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const priority = (String(formData.get("priority") ?? "MEDIUM")) as "LOW" | "MEDIUM" | "HIGH";

  const task = await prisma.task.create({
    data: {
      companyId: ctx.companyId,
      title,
      description: String(formData.get("description") ?? ""),
      priority,
    },
  });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "task.created",
    entityType: "Task",
    entityId: task.id,
  });
  revalidatePath("/app/tasks");
}
