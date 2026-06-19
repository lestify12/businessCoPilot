import { runAgent, isAiConfigured, z } from "@/lib/ai/runAgent";

export const followUpSchema = z.object({
  subject: z.string(),
  body: z.string(),
});

export type FollowUpDraft = z.infer<typeof followUpSchema>;

const SYSTEM = `You write a professional, friendly invoice follow-up email. Tone scales with how overdue the invoice is: a gentle reminder when barely late, firmer but always courteous when long overdue.

Rules:
- Include the invoice number, amount, and due date.
- Never threaten legal action or fabricate fees or interest.

Return JSON: { "subject": string, "body": string }`;

export async function draftFollowUp(input: {
  companyId: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  dueDate: Date;
  daysOverdue: number;
  inputRef?: string;
}): Promise<FollowUpDraft> {
  if (!isAiConfigured()) return heuristicFollowUp(input);

  return runAgent({
    companyId: input.companyId,
    agent: "FOLLOW_UP",
    tier: "smart",
    system: SYSTEM,
    schema: followUpSchema,
    inputRef: input.inputRef,
    prompt: `Invoice ${input.invoiceNumber} for ${input.customerName}.
Amount: ${input.currency} ${input.amount}.
Due date: ${input.dueDate.toISOString().slice(0, 10)}.
Days overdue: ${input.daysOverdue}.`,
  });
}

function heuristicFollowUp(input: {
  invoiceNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  dueDate: Date;
  daysOverdue: number;
}): FollowUpDraft {
  const tone =
    input.daysOverdue > 30
      ? "We'd appreciate your urgent attention to this overdue balance."
      : input.daysOverdue > 0
        ? "This is a friendly reminder that the payment is now past due."
        : "This is a friendly reminder ahead of the due date.";
  return {
    subject: `Reminder: Invoice ${input.invoiceNumber} (${input.currency} ${input.amount})`,
    body: `Hi ${input.customerName},

I hope you're doing well. ${tone}

Invoice: ${input.invoiceNumber}
Amount: ${input.currency} ${input.amount}
Due date: ${input.dueDate.toISOString().slice(0, 10)}

If you've already sent payment, please disregard this note. Otherwise, let us know if you have any questions.

Thank you,
Accounts Team`,
  };
}
