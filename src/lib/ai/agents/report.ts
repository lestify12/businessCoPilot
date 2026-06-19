import { runAgent, isAiConfigured, z } from "@/lib/ai/runAgent";

export const reportSchema = z.object({
  summary: z.string(),
  highlights: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type ReportContent = z.infer<typeof reportSchema>;

export interface ReportMetrics {
  newMessages: number;
  tasksCreated: number;
  quotesSent: number;
  quotesAccepted: number;
  invoicesPaid: number;
  invoicesOverdue: number;
}

const SYSTEM = `You are a business analyst. Given this week's aggregated metrics, write a concise executive summary for a business owner.

Return JSON:
{
  "summary": string (2-3 sentences),
  "highlights": string[] (3-5 bullet points),
  "recommendations": string[] (2-3 next actions)
}`;

export async function generateReport(input: {
  companyId: string;
  metrics: ReportMetrics;
}): Promise<ReportContent> {
  if (!isAiConfigured()) return heuristicReport(input.metrics);

  return runAgent({
    companyId: input.companyId,
    agent: "REPORT",
    tier: "smart",
    system: SYSTEM,
    schema: reportSchema,
    prompt: `Metrics for the period:\n${JSON.stringify(input.metrics, null, 2)}`,
  });
}

function heuristicReport(m: ReportMetrics): ReportContent {
  const acceptRate = m.quotesSent ? Math.round((m.quotesAccepted / m.quotesSent) * 100) : 0;
  return {
    summary: `This period the team handled ${m.newMessages} new messages, created ${m.tasksCreated} tasks, and sent ${m.quotesSent} quotations. ${m.invoicesOverdue} invoices are overdue.`,
    highlights: [
      `${m.newMessages} new messages triaged`,
      `${m.tasksCreated} tasks created`,
      `${m.quotesSent} quotes sent, ${m.quotesAccepted} accepted (${acceptRate}% win rate)`,
      `${m.invoicesPaid} invoices paid, ${m.invoicesOverdue} overdue`,
    ],
    recommendations: [
      m.invoicesOverdue > 0
        ? `Chase the ${m.invoicesOverdue} overdue invoices with follow-ups.`
        : "Keep invoicing cadence steady — no overdue invoices.",
      acceptRate < 50 && m.quotesSent > 0
        ? "Review quote pricing or follow-up speed to lift the win rate."
        : "Maintain quotation turnaround time.",
    ],
  };
}
