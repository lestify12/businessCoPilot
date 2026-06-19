import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/app/PageHeader";
import { KnowledgeClient, type DocView } from "@/components/app/KnowledgeClient";

export default async function KnowledgePage() {
  const ctx = await getTenantContext();

  const documents = await prisma.document.findMany({
    where: { companyId: ctx.companyId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { chunks: true } } },
  });

  const data: DocView[] = documents.map((d) => ({
    id: d.id,
    title: d.title,
    status: d.status,
    chunkCount: d._count.chunks,
  }));

  return (
    <div>
      <PageHeader
        title="Company Knowledge"
        description="Upload documents and ask questions — answers are cited from your own content (RAG)."
      />
      <KnowledgeClient documents={data} canManage={can(ctx.role, "knowledge.manage")} />
    </div>
  );
}
