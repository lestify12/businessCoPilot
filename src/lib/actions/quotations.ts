"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { sendEmail } from "@/lib/email";

interface LineItemInput {
  description: string;
  qty: number;
  unitPrice: number;
}

export async function saveQuotation(
  quotationId: string,
  data: {
    customerName: string;
    customerEmail: string;
    currency: string;
    taxRate: number;
    notes: string;
    lineItems: LineItemInput[];
  }
) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "quotation.write");

  const existing = await prisma.quotation.findFirst({
    where: { id: quotationId, companyId: ctx.companyId },
  });
  if (!existing) throw new Error("Quotation not found");

  const subtotal = data.lineItems.reduce((s, li) => s + li.qty * li.unitPrice, 0);
  const tax = subtotal * data.taxRate;

  await prisma.$transaction([
    prisma.quotationLineItem.deleteMany({ where: { quotationId } }),
    prisma.quotation.update({
      where: { id: quotationId },
      data: {
        customerName: data.customerName,
        customerEmail: data.customerEmail || null,
        currency: data.currency,
        taxRate: data.taxRate,
        subtotal,
        tax,
        total: subtotal + tax,
        notes: data.notes,
        lineItems: {
          create: data.lineItems.map((li) => ({
            description: li.description,
            qty: li.qty,
            unitPrice: li.unitPrice,
            lineTotal: li.qty * li.unitPrice,
          })),
        },
      },
    }),
  ]);

  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "quotation.updated",
    entityType: "Quotation",
    entityId: quotationId,
  });
  revalidatePath(`/app/quotations/${quotationId}`);
  revalidatePath("/app/quotations");
}

export async function sendQuotation(quotationId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "quotation.write");

  const quote = await prisma.quotation.findFirst({
    where: { id: quotationId, companyId: ctx.companyId },
    include: { lineItems: true },
  });
  if (!quote) throw new Error("Quotation not found");

  const lines = quote.lineItems
    .map((li) => `- ${li.description} ×${li.qty} @ ${quote.currency} ${li.unitPrice} = ${quote.currency} ${li.lineTotal}`)
    .join("\n");

  const { delivered } = await sendEmail({
    to: quote.customerEmail ?? "customer@example.com",
    subject: `Quotation from ${ctx.companyName}`,
    body: `Hi ${quote.customerName},\n\nPlease find your quotation below:\n\n${lines}\n\nSubtotal: ${quote.currency} ${quote.subtotal}\nTax: ${quote.currency} ${quote.tax}\nTotal: ${quote.currency} ${quote.total}\n\n${quote.notes ?? ""}\n\nThank you,\n${ctx.companyName}`,
  });

  await prisma.quotation.update({ where: { id: quotationId }, data: { status: "SENT" } });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "quotation.sent",
    entityType: "Quotation",
    entityId: quotationId,
    metadata: { delivered },
  });
  revalidatePath(`/app/quotations/${quotationId}`);
  revalidatePath("/app/quotations");
}

/** Convert an accepted quotation into an invoice. */
export async function convertToInvoice(quotationId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "invoice.write");

  const quote = await prisma.quotation.findFirst({
    where: { id: quotationId, companyId: ctx.companyId },
  });
  if (!quote) throw new Error("Quotation not found");

  const count = await prisma.invoice.count({ where: { companyId: ctx.companyId } });
  const number = `INV-${String(1000 + count + 1)}`;
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 14);

  const invoice = await prisma.invoice.create({
    data: {
      companyId: ctx.companyId,
      quotationId: quote.id,
      customerName: quote.customerName,
      customerEmail: quote.customerEmail,
      amount: quote.total,
      currency: quote.currency,
      status: "SENT",
      number,
      dueDate,
    },
  });

  await prisma.quotation.update({ where: { id: quotationId }, data: { status: "ACCEPTED" } });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "invoice.created",
    entityType: "Invoice",
    entityId: invoice.id,
    metadata: { fromQuotation: quotationId, number },
  });
  revalidatePath("/app/invoices");
  revalidatePath(`/app/quotations/${quotationId}`);
  return invoice.id;
}
