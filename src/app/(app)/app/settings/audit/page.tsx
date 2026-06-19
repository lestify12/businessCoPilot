import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { relativeTime } from "@/lib/utils";

export default async function AuditPage() {
  const ctx = await getTenantContext();

  if (!can(ctx.role, "audit.view")) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        You don't have permission to view the audit log. Ask an admin or owner.
      </p>
    );
  }

  const [logs, runs] = await Promise.all([
    prisma.auditLog.findMany({
      where: { companyId: ctx.companyId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.aiRun.findMany({
      where: { companyId: ctx.companyId },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Activity history</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {logs.map((l) => (
                <li key={l.id} className="flex items-center justify-between py-2">
                  <div>
                    <span className="font-medium">{l.action}</span>
                    <span className="ml-2 text-muted-foreground">by {l.actorLabel}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{relativeTime(l.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">AI run history</CardTitle>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No AI runs yet.</p>
          ) : (
            <ul className="divide-y text-sm">
              {runs.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === "SUCCESS" ? "success" : "destructive"}>{r.agent}</Badge>
                    <span className="text-xs text-muted-foreground">{r.model}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{r.tokensIn + r.tokensOut} tok</span>
                    <span>{r.latencyMs}ms</span>
                    <span>{relativeTime(r.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
