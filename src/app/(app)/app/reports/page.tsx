import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GenerateReportButton } from "@/components/app/GenerateReportButton";
import { formatDate } from "@/lib/utils";

interface ReportContent {
  summary: string;
  highlights: string[];
  recommendations: string[];
}

export default async function ReportsPage() {
  const ctx = await getTenantContext();
  const reports = await prisma.report.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="AI-written executive summaries with highlights and recommended actions."
        action={can(ctx.role, "report.generate") ? <GenerateReportButton /> : undefined}
      />

      {reports.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            No reports yet. Generate your first weekly summary.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const content = (r.data as unknown as { content: ReportContent }).content;
            return (
              <Card key={r.id}>
                <CardHeader className="flex-row items-center justify-between">
                  <CardTitle className="text-base">
                    Weekly summary · {formatDate(r.periodStart)} – {formatDate(r.periodEnd)}
                  </CardTitle>
                  <Badge variant="info">AI generated</Badge>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <p>{content.summary}</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-1 font-medium">Highlights</p>
                      <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                        {content.highlights.map((h, i) => <li key={i}>{h}</li>)}
                      </ul>
                    </div>
                    <div>
                      <p className="mb-1 font-medium">Recommended actions</p>
                      <ul className="list-inside list-disc space-y-1 text-muted-foreground">
                        {content.recommendations.map((h, i) => <li key={i}>{h}</li>)}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
