import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { QuotationEditor, type QuotationData } from "@/components/app/QuotationEditor";

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getTenantContext();

  const quote = await prisma.quotation.findFirst({
    where: { id, companyId: ctx.companyId },
    include: { lineItems: true },
  });
  if (!quote) notFound();

  const data: QuotationData = {
    id: quote.id,
    status: quote.status,
    customerName: quote.customerName,
    customerEmail: quote.customerEmail ?? "",
    currency: quote.currency,
    taxRate: quote.taxRate,
    notes: quote.notes ?? "",
    lineItems: quote.lineItems.map((li) => ({
      description: li.description,
      qty: li.qty,
      unitPrice: li.unitPrice,
    })),
  };

  return (
    <div>
      <Link
        href="/app/quotations"
        className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to quotations
      </Link>
      <PageHeader title={`Quotation · ${quote.customerName}`} description="Review and edit the AI draft, then send." />
      <QuotationEditor quote={data} canWrite={can(ctx.role, "quotation.write")} />
    </div>
  );
}
