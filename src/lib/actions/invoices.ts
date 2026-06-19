"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";
import { draftFollowUp } from "@/lib/ai/agents/followUp";

function daysOverdue(dueDate: Date): number {
  return Math.floor((Date.now() - dueDate.getTime()) / 86400000);
}

/** AI-draft a follow-up for an invoice and save it as SCHEDULED. */
export async function generateFollowUp(invoiceId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "followup.send");

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, companyId: ctx.companyId },
  });
  if (!invoice) throw new Error("Invoice not found");

  const draft = await draftFollowUp({
    companyId: ctx.companyId,
    invoiceNumber: invoice.number,
    customerName: invoice.customerName,
    amount: invoice.amount,
    currency: invoice.currency,
    dueDate: invoice.dueDate,
    daysOverdue: Math.max(0, daysOverdue(invoice.dueDate)),
    inputRef: invoice.id,
  });

  const followUp = await prisma.followUp.create({
    data: {
      companyId: ctx.companyId,
      invoiceId: invoice.id,
      subject: draft.subject,
      aiDraft: draft.body,
      status: "SCHEDULED",
    },
  });

  await logAudit({
    companyId: ctx.companyId,
    actorLabel: "AI · Follow-up",
    action: "followup.drafted",
    entityType: "FollowUp",
    entityId: followUp.id,
    metadata: { invoice: invoice.number },
  });
  revalidatePath("/app/invoices");
}

export async function sendFollowUp(followUpId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "followup.send");

  const followUp = await prisma.followUp.findFirst({
    where: { id: followUpId, companyId: ctx.companyId },
    include: { invoice: true },
  });
  if (!followUp) throw new Error("Follow-up not found");

  const { delivered } = await sendEmail({
    to: followUp.invoice.customerEmail ?? "customer@example.com",
    subject: followUp.subject ?? "Invoice reminder",
    body: followUp.aiDraft ?? "",
  });

  await prisma.followUp.update({
    where: { id: followUpId },
    data: { status: "SENT", sentAt: new Date() },
  });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "followup.sent",
    entityType: "FollowUp",
    entityId: followUpId,
    metadata: { delivered, invoice: followUp.invoice.number },
  });
  revalidatePath("/app/invoices");
}

export async function markInvoicePaid(invoiceId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "invoice.write");

  await prisma.invoice.updateMany({
    where: { id: invoiceId, companyId: ctx.companyId },
    data: { status: "PAID" },
  });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "invoice.paid",
    entityType: "Invoice",
    entityId: invoiceId,
  });
  revalidatePath("/app/invoices");
}
