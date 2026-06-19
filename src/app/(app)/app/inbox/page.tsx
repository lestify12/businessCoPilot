import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { InboxClient, type InboxMessage } from "@/components/app/InboxClient";

export default async function InboxPage() {
  const ctx = await getTenantContext();

  const messages = await prisma.message.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { receivedAt: "desc" },
    take: 50,
  });

  const data: InboxMessage[] = messages.map((m) => ({
    id: m.id,
    provider: m.provider,
    sender: m.sender,
    subject: m.subject,
    body: m.body,
    status: m.status,
    aiIntent: m.aiIntent,
    aiUrgency: m.aiUrgency,
    aiSummary: m.aiSummary,
    suggestedActions:
      (m.raw as { suggestedActions?: string[] } | null)?.suggestedActions ?? [],
    receivedAt: m.receivedAt.toISOString(),
  }));

  return (
    <div>
      <PageHeader
        title="Inbox Hub"
        description="Unified messages from Gmail, WhatsApp, Slack and CRM — triaged by AI."
      />
      <InboxClient messages={data} canAct={can(ctx.role, "ai.run")} />
    </div>
  );
}
