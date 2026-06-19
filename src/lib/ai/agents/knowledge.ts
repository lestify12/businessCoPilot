import { runAgent, isAiConfigured, z } from "@/lib/ai/runAgent";
import { prisma } from "@/lib/prisma";
import { embedText, cosineSimilarity } from "@/lib/ai/embeddings";

export const knowledgeSchema = z.object({
  answer: z.string(),
  citations: z.array(
    z.object({
      documentTitle: z.string(),
      chunkId: z.string(),
    })
  ),
});

export type KnowledgeAnswer = z.infer<typeof knowledgeSchema>;

interface RetrievedChunk {
  chunkId: string;
  documentTitle: string;
  content: string;
  score: number;
}

/** Embed the query, score all company chunks, return the top matches. */
export async function retrieveChunks(
  companyId: string,
  question: string,
  topK = 4
): Promise<RetrievedChunk[]> {
  const chunks = await prisma.documentChunk.findMany({
    where: { companyId },
    include: { document: { select: { title: true } } },
  });
  if (chunks.length === 0) return [];

  const queryVec = embedText(question);
  return chunks
    .map((c) => ({
      chunkId: c.id,
      documentTitle: c.document.title,
      content: c.content,
      score: cosineSimilarity(queryVec, c.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

const SYSTEM = `You answer questions using ONLY the provided context snippets from company documents. Cite the source document title(s) you used by their chunk id.

Rules:
- Use only the context. Do not use outside knowledge.
- If the answer is not in the context, set answer to "I couldn't find that in the company documents." and return empty citations.

Return JSON:
{ "answer": string, "citations": [{ "documentTitle": string, "chunkId": string }] }`;

export async function answerFromKnowledge(input: {
  companyId: string;
  question: string;
}): Promise<{ result: KnowledgeAnswer; sources: RetrievedChunk[] }> {
  const sources = await retrieveChunks(input.companyId, input.question);

  if (sources.length === 0) {
    return {
      result: {
        answer: "I couldn't find that in the company documents.",
        citations: [],
      },
      sources,
    };
  }

  if (!isAiConfigured()) {
    // Extractive fallback: return the best-matching snippet with a citation.
    const top = sources[0];
    return {
      result: {
        answer: top.content,
        citations: [{ documentTitle: top.documentTitle, chunkId: top.chunkId }],
      },
      sources,
    };
  }

  const context = sources
    .map((s) => `[chunkId: ${s.chunkId}] (from "${s.documentTitle}")\n${s.content}`)
    .join("\n\n---\n\n");

  const result = await runAgent({
    companyId: input.companyId,
    agent: "KNOWLEDGE",
    tier: "smart",
    system: SYSTEM,
    schema: knowledgeSchema,
    prompt: `Context:\n${context}\n\nQuestion: ${input.question}`,
  });

  return { result, sources };
}
