import Link from "next/link";
import { getTenantContext } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency, formatDate } from "@/lib/utils";

const statusVariant = {
  DRAFT: "secondary",
  SENT: "info",
  ACCEPTED: "success",
  REJECTED: "destructive",
} as const;

export default async function QuotationsPage() {
  const ctx = await getTenantContext();
  const quotations = await prisma.quotation.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="AI-drafted quotes from inbound requests. Edit, then send."
      />
      {quotations.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No quotations yet. Draft one from a message in the{" "}
            <Link href="/app/inbox" className="text-primary hover:underline">Inbox</Link>.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Total</th>
                <th className="px-4 py-2.5">Created</th>
                <th className="px-4 py-2.5">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {quotations.map((q) => (
                <tr key={q.id} className="hover:bg-accent/30">
                  <td className="px-4 py-3">
                    <Link href={`/app/quotations/${q.id}`} className="font-medium text-primary hover:underline">
                      {q.customerName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant[q.status]}>{q.status}</Badge>
                  </td>
                  <td className="px-4 py-3">{formatCurrency(q.total, q.currency)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(q.createdAt)}</td>
                  <td className="px-4 py-3">
                    {q.createdByAi ? <Badge variant="info">AI</Badge> : <span className="text-muted-foreground">Manual</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
