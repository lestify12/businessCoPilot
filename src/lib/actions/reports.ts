"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { generateReport, type ReportMetrics } from "@/lib/ai/agents/report";

export async function generateWeeklyReport() {
  const ctx = await getTenantContext();
  authorize(ctx.role, "report.generate");

  const periodEnd = new Date();
  const periodStart = new Date(periodEnd.getTime() - 7 * 86400000);
  const where = { companyId: ctx.companyId, gte: periodStart };

  const [newMessages, tasksCreated, quotesSent, quotesAccepted, invoicesPaid, invoicesOverdue] =
    await Promise.all([
      prisma.message.count({ where: { companyId: ctx.companyId, receivedAt: { gte: periodStart } } }),
      prisma.task.count({ where: { companyId: ctx.companyId, createdAt: { gte: periodStart } } }),
      prisma.quotation.count({ where: { companyId: ctx.companyId, status: { in: ["SENT", "ACCEPTED"] } } }),
      prisma.quotation.count({ where: { companyId: ctx.companyId, status: "ACCEPTED" } }),
      prisma.invoice.count({ where: { companyId: ctx.companyId, status: "PAID" } }),
      prisma.invoice.count({ where: { companyId: ctx.companyId, status: "OVERDUE" } }),
    ]);
  void where;

  const metrics: ReportMetrics = {
    newMessages,
    tasksCreated,
    quotesSent,
    quotesAccepted,
    invoicesPaid,
    invoicesOverdue,
  };

  const content = await generateReport({ companyId: ctx.companyId, metrics });

  const report = await prisma.report.create({
    data: {
      companyId: ctx.companyId,
      type: "weekly_summary",
      periodStart,
      periodEnd,
      generatedByAi: true,
      data: { metrics, content } as object,
    },
  });

  await logAudit({
    companyId: ctx.companyId,
    actorLabel: "AI · Report",
    action: "report.generated",
    entityType: "Report",
    entityId: report.id,
  });
  revalidatePath("/app/reports");
}
