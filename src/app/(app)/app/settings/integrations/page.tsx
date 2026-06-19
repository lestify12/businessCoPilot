import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { IntegrationsClient, type IntegrationView } from "@/components/app/IntegrationsClient";
import { ALL_PROVIDERS } from "@/lib/integrations/providers";

export default async function IntegrationsPage() {
  const ctx = await getTenantContext();
  const integrations = await prisma.integration.findMany({
    where: { companyId: ctx.companyId },
  });

  const byProvider = new Map(integrations.map((i) => [i.provider, i]));
  const data: IntegrationView[] = ALL_PROVIDERS.map((p) => {
    const i = byProvider.get(p);
    return { provider: p, status: i?.status ?? "DISCONNECTED", isMock: i?.isMock ?? true };
  });

  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">
        MVP uses mock providers so every AI feature works in a demo. The provider
        interface lets a real OAuth integration drop in without code changes.
      </p>
      <IntegrationsClient integrations={data} canManage={can(ctx.role, "integration.manage")} />
    </div>
  );
}
