"use server";

import { revalidatePath } from "next/cache";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { chunkText, embedText } from "@/lib/ai/embeddings";
import { answerFromKnowledge } from "@/lib/ai/agents/knowledge";

/** Ingest a document: chunk, embed, and store for retrieval. */
export async function addDocument(title: string, content: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "knowledge.manage");

  if (!title.trim() || !content.trim()) throw new Error("Title and content required");

  const chunks = chunkText(content);
  const document = await prisma.document.create({
    data: {
      companyId: ctx.companyId,
      title: title.trim(),
      mimeType: "text/plain",
      status: "READY",
      uploadedById: ctx.userId,
      chunks: {
        create: chunks.map((c) => ({
          companyId: ctx.companyId,
          content: c,
          embedding: embedText(c),
        })),
      },
    },
  });

  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "document.added",
    entityType: "Document",
    entityId: document.id,
    metadata: { chunks: chunks.length },
  });
  revalidatePath("/app/knowledge");
}

export async function deleteDocument(documentId: string) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "knowledge.manage");
  await prisma.document.deleteMany({ where: { id: documentId, companyId: ctx.companyId } });
  revalidatePath("/app/knowledge");
}

export interface AskResult {
  answer: string;
  citations: { documentTitle: string; chunkId: string }[];
}

export async function askKnowledge(question: string): Promise<AskResult> {
  const ctx = await getTenantContext();
  authorize(ctx.role, "knowledge.ask");

  const { result } = await answerFromKnowledge({ companyId: ctx.companyId, question });

  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "knowledge.queried",
    metadata: { question: question.slice(0, 200), citations: result.citations.length },
  });

  return result;
}
