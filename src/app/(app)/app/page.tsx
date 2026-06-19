import Link from "next/link";
import { Inbox, ListChecks, FileText, Receipt, Sparkles } from "lucide-react";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export default async function DashboardPage() {
  const ctx = await getTenantContext();
  const companyId = ctx.companyId;

  const [unread, openTasks, pendingQuotes, overdueInvoices, recentRuns] =
    await Promise.all([
      prisma.message.count({ where: { companyId, status: "UNREAD" } }),
      prisma.task.count({ where: { companyId, status: { not: "DONE" } } }),
      prisma.quotation.count({ where: { companyId, status: { in: ["DRAFT", "SENT"] } } }),
      prisma.invoice.count({ where: { companyId, status: "OVERDUE" } }),
      prisma.aiRun.findMany({
        where: { companyId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
    ]);

  const kpis = [
    { label: "Unread messages", value: unread, icon: Inbox, href: "/app/inbox" },
    { label: "Open tasks", value: openTasks, icon: ListChecks, href: "/app/tasks" },
    { label: "Pending quotes", value: pendingQuotes, icon: FileText, href: "/app/quotations" },
    { label: "Overdue invoices", value: overdueInvoices, icon: Receipt, href: "/app/invoices" },
  ];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${ctx.userName ?? "there"}`}
        description="Your AI operations overview for today."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href}>
            <Card className="transition-colors hover:bg-accent/40">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-sm text-muted-foreground">{k.label}</p>
                  <p className="mt-1 text-3xl font-semibold">{k.value}</p>
                </div>
                <k.icon className="h-8 w-8 text-primary/70" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> Recent AI activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentRuns.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No AI runs yet. Head to the Inbox and triage a message or draft a
                quotation to see activity here.
              </p>
            ) : (
              <ul className="divide-y">
                {recentRuns.map((run) => (
                  <li key={run.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div className="flex items-center gap-3">
                      <Badge variant={run.status === "SUCCESS" ? "success" : "destructive"}>
                        {run.agent}
                      </Badge>
                      <span className="text-muted-foreground">{run.model}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{run.tokensIn + run.tokensOut} tok</span>
                      <span>{run.latencyMs}ms</span>
                      <span>{relativeTime(run.createdAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Link href="/app/inbox" className="block rounded-md border p-3 hover:bg-accent/40">
              📥 Triage the inbox
            </Link>
            <Link href="/app/quotations" className="block rounded-md border p-3 hover:bg-accent/40">
              📝 Draft a quotation
            </Link>
            <Link href="/app/invoices" className="block rounded-md border p-3 hover:bg-accent/40">
              🔔 Chase overdue invoices
            </Link>
            <Link href="/app/knowledge" className="block rounded-md border p-3 hover:bg-accent/40">
              📚 Ask the company knowledge base
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
