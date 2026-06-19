"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellRing, Send, Check, Loader2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { generateFollowUp, sendFollowUp, markInvoicePaid } from "@/lib/actions/invoices";

export interface FollowUpView {
  id: string;
  subject: string | null;
  aiDraft: string | null;
  status: string;
}

export interface InvoiceView {
  id: string;
  number: string;
  customerName: string;
  amount: number;
  currency: string;
  status: string;
  dueDate: string;
  followUps: FollowUpView[];
}

const statusVariant: Record<string, "secondary" | "info" | "success" | "destructive"> = {
  DRAFT: "secondary",
  SENT: "info",
  PAID: "success",
  OVERDUE: "destructive",
};

export function InvoiceList({ invoices, canAct }: { invoices: InvoiceView[]; canAct: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  function run(fn: () => Promise<unknown>, key: string) {
    setBusy(key);
    startTransition(async () => {
      await fn();
      setBusy(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {invoices.map((inv) => {
        const isOpen = expanded === inv.id;
        const draft = inv.followUps.find((f) => f.status === "SCHEDULED");
        return (
          <div key={inv.id} className="rounded-lg border">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <button onClick={() => setExpanded(isOpen ? null : inv.id)}>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <div>
                  <p className="font-medium">
                    {inv.number} · {inv.customerName}
                  </p>
                  <p className="text-xs text-muted-foreground">Due {formatDate(inv.dueDate)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-medium">{formatCurrency(inv.amount, inv.currency)}</span>
                <Badge variant={statusVariant[inv.status] ?? "secondary"}>{inv.status}</Badge>
                {canAct && inv.status !== "PAID" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => run(() => generateFollowUp(inv.id), `gen-${inv.id}`)}
                    >
                      {busy === `gen-${inv.id}` ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BellRing className="h-3.5 w-3.5" />
                      )}
                      Draft follow-up
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending}
                      onClick={() => run(() => markInvoicePaid(inv.id), `paid-${inv.id}`)}
                    >
                      <Check className="h-3.5 w-3.5" /> Mark paid
                    </Button>
                  </>
                )}
              </div>
            </div>

            {isOpen && (
              <div className="border-t bg-secondary/20 p-4">
                {inv.followUps.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No follow-ups yet. Click "Draft follow-up" to have AI write one.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {inv.followUps.map((f) => (
                      <li key={f.id} className="rounded-md border bg-background p-3">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-sm font-medium">{f.subject}</span>
                          <Badge variant={f.status === "SENT" ? "success" : "warning"}>
                            {f.status}
                          </Badge>
                        </div>
                        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{f.aiDraft}</p>
                        {canAct && f.status === "SCHEDULED" && (
                          <Button
                            size="sm"
                            className="mt-2"
                            disabled={pending}
                            onClick={() => run(() => sendFollowUp(f.id), `send-${f.id}`)}
                          >
                            {busy === `send-${f.id}` ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Send className="h-3.5 w-3.5" />
                            )}
                            Approve & send
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {draft && <p className="sr-only">has draft</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
