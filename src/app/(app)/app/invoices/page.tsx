import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { InvoiceList, type InvoiceView } from "@/components/app/InvoiceList";

export default async function InvoicesPage() {
  const ctx = await getTenantContext();

  // Mark anything past due as OVERDUE on load (lightweight demo-time refresh).
  await prisma.invoice.updateMany({
    where: { companyId: ctx.companyId, status: "SENT", dueDate: { lt: new Date() } },
    data: { status: "OVERDUE" },
  });

  const invoices = await prisma.invoice.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { issuedAt: "desc" },
    include: { followUps: { orderBy: { createdAt: "desc" } } },
  });

  const data: InvoiceView[] = invoices.map((inv) => ({
    id: inv.id,
    number: inv.number,
    customerName: inv.customerName,
    amount: inv.amount,
    currency: inv.currency,
    status: inv.status,
    dueDate: inv.dueDate.toISOString(),
    followUps: inv.followUps.map((f) => ({
      id: f.id,
      subject: f.subject,
      aiDraft: f.aiDraft,
      status: f.status,
    })),
  }));

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Track invoices and let AI chase the overdue ones with tailored follow-ups."
      />
      {data.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No invoices yet. Convert an accepted quotation into an invoice to get started.
          </CardContent>
        </Card>
      ) : (
        <InvoiceList invoices={data} canAct={can(ctx.role, "followup.send")} />
      )}
    </div>
  );
}
