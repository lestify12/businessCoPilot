import { describe, it, expect } from "vitest";
import { extractJson } from "@/lib/ai/runAgent";
import { heuristicTriage } from "@/lib/ai/agents/triage";
import { chunkText, embedText, cosineSimilarity } from "@/lib/ai/embeddings";

describe("extractJson", () => {
  it("parses a bare JSON object", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });
  it("parses JSON inside markdown fences with prose around it", () => {
    const text = 'Sure!\n```json\n{"intent":"task"}\n```\nDone.';
    expect(extractJson(text)).toEqual({ intent: "task" });
  });
  it("throws when no object is present", () => {
    expect(() => extractJson("no json here")).toThrow();
  });
});

describe("heuristicTriage", () => {
  it("detects a quote request", () => {
    const r = heuristicTriage("How much for 50 notebooks? Please send a quotation.");
    expect(r.intent).toBe("quote_request");
    expect(r.suggestedActions).toContain("draft_quote");
  });
  it("flags urgency", () => {
    expect(heuristicTriage("URGENT need this asap").urgency).toBe("high");
  });
});

describe("embeddings retrieval", () => {
  it("ranks the relevant chunk highest", () => {
    const docs = ["Our refund policy allows 14 day returns", "Pricing for t-shirts is 9.50 each"];
    const q = embedText("what is the refund policy");
    const scores = docs.map((d) => cosineSimilarity(q, embedText(d)));
    expect(scores[0]).toBeGreaterThan(scores[1]);
  });
  it("chunks long text", () => {
    const chunks = chunkText("a\n\n".repeat(500) + "end");
    expect(chunks.length).toBeGreaterThan(0);
  });
});
