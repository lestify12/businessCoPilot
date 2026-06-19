"use server";

import { revalidatePath } from "next/cache";
import { Provider } from "@prisma/client";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { getProvider } from "@/lib/integrations/providers";
import { triageMessage } from "@/lib/ai/agents/triage";
import { draftTask } from "@/lib/ai/agents/taskCreator";
import { draftQuotation, computeTotals } from "@/lib/ai/agents/quotation";

const priorityMap = { low: "LOW", medium: "MEDIUM", high: "HIGH" } as const;

/** Simulate an inbound message on a provider, then AI-triage it. */
export async function simulateMessage(provider: Provider) {
  const ctx = await getTenantContext();

  const integration = await prisma.integration.findUnique({
    where: { companyId_provider: { companyId: ctx.companyId, provider } },
  });
  if (!integration) throw new Error("Integration not found");

  const sample = await getProvider(provider).simulateOne();
  const triage = await triageMessage({
    companyId: ctx.companyId,
    sender: sample.sender,
    subject: sample.subject,
    body: sample.body,
  });

  const message = await prisma.message.create({
    data: {
      companyId: ctx.companyId,
      integrationId: integration.id,
      provider,
      externalId: sample.externalId,
      sender: sample.sender,
      subject: sample.subject,
      body: sample.body,
      aiIntent: triage.intent,
      aiUrgency: priorityMap[triage.urgency],
      aiCategory: triage.category,
      aiSummary: triage.summary,
      raw: { suggestedActions: triage.suggestedActions, entities: triage.extractedEntities },
    },
  });

  await logAudit({
    companyId: ctx.companyId,
    actorLabel: "AI · Triage",
    action: "message.triaged",
    entityType: "Message",
    entityId: message.id,
    metadata: { intent: triage.intent, urgency: triage.urgency },
  });

  revalidatePath("/app/inbox");
}

export async function markMessageRead(messageId: string) {
  const ctx = await getTenantContext();
  await prisma.message.updateMany({
    where: { id: messageId, companyId: ctx.companyId },
    data: { status: "READ" },
  });
  revalidatePath("/app/inbox");
}

/** Create a task from a message using the Task Creator agent. */
export async function createTaskFromMessage(messageId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "task.write");

  const message = await prisma.message.findFirst({
    where: { id: messageId, companyId: ctx.companyId },
  });
  if (!message) throw new Error("Message not found");

  const draft = await draftTask({
    companyId: ctx.companyId,
    body: message.body,
    inputRef: message.id,
  });

  const task = await prisma.task.create({
    data: {
      companyId: ctx.companyId,
      title: draft.title,
      description: draft.description,
      priority: priorityMap[draft.priority],
      dueDate: draft.dueDate ? new Date(draft.dueDate) : null,
      sourceMessageId: message.id,
      createdByAi: true,
    },
  });

  await prisma.message.update({ where: { id: message.id }, data: { status: "READ" } });
  await logAudit({
    companyId: ctx.companyId,
    actorLabel: "AI · Task Creator",
    action: "task.created",
    entityType: "Task",
    entityId: task.id,
    metadata: { fromMessage: message.id },
  });

  revalidatePath("/app/inbox");
  revalidatePath("/app/tasks");
  return task.id;
}

/** Draft a quotation from a message using the Quotation agent. */
export async function createQuoteFromMessage(messageId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "quotation.write");

  const message = await prisma.message.findFirst({
    where: { id: messageId, companyId: ctx.companyId },
  });
  if (!message) throw new Error("Message not found");

  const entities = (message.raw as { entities?: { customerName?: string } } | null)?.entities;
  const draft = await draftQuotation({
    companyId: ctx.companyId,
    body: message.body,
    customerName: entities?.customerName ?? message.sender,
    inputRef: message.id,
  });
  const totals = computeTotals(draft);

  const quotation = await prisma.quotation.create({
    data: {
      companyId: ctx.companyId,
      customerName: draft.customerName,
      currency: draft.currency,
      taxRate: draft.taxRate,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      notes: draft.notes,
      sourceMessageId: message.id,
      createdByAi: true,
      lineItems: {
        create: draft.lineItems.map((li) => ({
          description: li.description,
          qty: li.qty,
          unitPrice: li.unitPrice,
          lineTotal: li.qty * li.unitPrice,
        })),
      },
    },
  });

  await prisma.message.update({ where: { id: message.id }, data: { status: "READ" } });
  await logAudit({
    companyId: ctx.companyId,
    actorLabel: "AI · Quotation",
    action: "quotation.drafted",
    entityType: "Quotation",
    entityId: quotation.id,
    metadata: { fromMessage: message.id, total: totals.total },
  });

  revalidatePath("/app/inbox");
  revalidatePath("/app/quotations");
  return quotation.id;
}
