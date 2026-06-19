import Anthropic from "@anthropic-ai/sdk";
import { z, ZodSchema } from "zod";
import { AiAgent } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const SMART_MODEL = process.env.CLAUDE_MODEL_SMART ?? "claude-opus-4-8";
const FAST_MODEL = process.env.CLAUDE_MODEL_FAST ?? "claude-haiku-4-5-20251001";

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? "" });
  }
  return client;
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

interface RunAgentArgs<T> {
  companyId: string;
  agent: AiAgent;
  system: string;
  prompt: string;
  schema: ZodSchema<T>;
  tier?: "smart" | "fast";
  inputRef?: string;
  maxRetries?: number;
}

/**
 * Shared agent runner: calls Claude, coerces the reply to JSON, validates it
 * with Zod (retrying once on invalid output), and logs every run to AiRun.
 * This single choke point makes every AI workflow demo-safe and observable.
 */
export async function runAgent<T>(args: RunAgentArgs<T>): Promise<T> {
  const model = args.tier === "fast" ? FAST_MODEL : SMART_MODEL;
  const maxRetries = args.maxRetries ?? 1;
  const started = Date.now();

  let lastError: unknown;
  let tokensIn = 0;
  let tokensOut = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const message = await getClient().messages.create({
        model,
        max_tokens: 1500,
        system:
          args.system +
          "\n\nRespond with a single valid JSON object and nothing else. Do not wrap it in markdown code fences.",
        messages: [
          {
            role: "user",
            content:
              attempt === 0
                ? args.prompt
                : `${args.prompt}\n\nYour previous reply was not valid JSON matching the required schema. Return ONLY the corrected JSON object.`,
          },
        ],
      });

      tokensIn += message.usage.input_tokens;
      tokensOut += message.usage.output_tokens;

      const text = message.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");

      const parsed = args.schema.parse(extractJson(text));

      await prisma.aiRun.create({
        data: {
          companyId: args.companyId,
          agent: args.agent,
          model,
          status: "SUCCESS",
          inputRef: args.inputRef,
          tokensIn,
          tokensOut,
          latencyMs: Date.now() - started,
        },
      });

      return parsed;
    } catch (err) {
      lastError = err;
    }
  }

  await prisma.aiRun.create({
    data: {
      companyId: args.companyId,
      agent: args.agent,
      model,
      status: "ERROR",
      inputRef: args.inputRef,
      tokensIn,
      tokensOut,
      latencyMs: Date.now() - started,
      error: lastError instanceof Error ? lastError.message : String(lastError),
    },
  });

  throw lastError;
}

/** Pulls a JSON object out of a model reply, tolerating stray prose/fences. */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("No JSON object found in model output");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

export { z };
