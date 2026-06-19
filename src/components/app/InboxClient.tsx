"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, MessageCircle, Hash, Database, Plus, ListChecks, FileText, Loader2 } from "lucide-react";
import type { Provider } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, relativeTime } from "@/lib/utils";
import {
  simulateMessage,
  markMessageRead,
  createTaskFromMessage,
  createQuoteFromMessage,
} from "@/lib/actions/inbox";

export interface InboxMessage {
  id: string;
  provider: Provider;
  sender: string;
  subject: string | null;
  body: string;
  status: string;
  aiIntent: string | null;
  aiUrgency: string | null;
  aiSummary: string | null;
  suggestedActions: string[];
  receivedAt: string;
}

const providerMeta: Record<Provider, { icon: typeof Mail; label: string; color: string }> = {
  GMAIL: { icon: Mail, label: "Gmail", color: "text-red-600" },
  WHATSAPP: { icon: MessageCircle, label: "WhatsApp", color: "text-green-600" },
  SLACK: { icon: Hash, label: "Slack", color: "text-purple-600" },
  CRM: { icon: Database, label: "CRM", color: "text-blue-600" },
};

const urgencyVariant: Record<string, "destructive" | "warning" | "secondary"> = {
  HIGH: "destructive",
  MEDIUM: "warning",
  LOW: "secondary",
};

export function InboxClient({
  messages,
  canAct,
}: {
  messages: InboxMessage[];
  canAct: boolean;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(messages[0]?.id ?? null);
  const [filter, setFilter] = useState<Provider | "ALL">("ALL");
  const [pending, startTransition] = useTransition();
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const filtered = filter === "ALL" ? messages : messages.filter((m) => m.provider === filter);
  const selected = filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? null;

  function run(action: () => Promise<unknown>, label: string, navigate?: (id: string) => void) {
    setBusyAction(label);
    startTransition(async () => {
      const res = await action();
      setBusyAction(null);
      if (navigate && typeof res === "string") navigate(res);
      else router.refresh();
    });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">Simulate inbound:</span>
        {(Object.keys(providerMeta) as Provider[]).map((p) => {
          const Meta = providerMeta[p];
          return (
            <Button
              key={p}
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => run(() => simulateMessage(p), `sim-${p}`)}
            >
              {busyAction === `sim-${p}` ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <Meta.icon className={cn("h-3.5 w-3.5", Meta.color)} />
              {Meta.label}
            </Button>
          );
        })}
      </div>

      <div className="mb-3 flex gap-2">
        {(["ALL", "GMAIL", "WHATSAPP", "SLACK", "CRM"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium",
              filter === f ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
            )}
          >
            {f === "ALL" ? "All" : providerMeta[f].label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-2">
          {filtered.length === 0 && (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No messages yet. Click a "Simulate inbound" button above to receive one.
            </p>
          )}
          {filtered.map((m) => {
            const Meta = providerMeta[m.provider];
            return (
              <button
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className={cn(
                  "flex w-full flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors",
                  selected?.id === m.id ? "border-primary bg-accent/40" : "hover:bg-accent/30",
                  m.status === "UNREAD" && "border-l-2 border-l-primary"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Meta.icon className={cn("h-3.5 w-3.5", Meta.color)} />
                    {m.sender}
                  </span>
                  <span className="text-xs text-muted-foreground">{relativeTime(m.receivedAt)}</span>
                </div>
                <span className="line-clamp-1 text-sm text-muted-foreground">
                  {m.subject ?? m.body}
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {m.aiIntent && <Badge variant="info">{m.aiIntent.replace("_", " ")}</Badge>}
                  {m.aiUrgency && (
                    <Badge variant={urgencyVariant[m.aiUrgency] ?? "secondary"}>{m.aiUrgency}</Badge>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div>
          {selected ? (
            <div className="rounded-lg border p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{selected.sender}</p>
                  <p className="text-sm text-muted-foreground">
                    {providerMeta[selected.provider].label} · {relativeTime(selected.receivedAt)}
                  </p>
                </div>
                {selected.status === "UNREAD" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => run(() => markMessageRead(selected.id), "read")}
                  >
                    Mark read
                  </Button>
                )}
              </div>

              {selected.subject && <p className="mt-4 font-medium">{selected.subject}</p>}
              <p className="mt-2 whitespace-pre-wrap text-sm">{selected.body}</p>

              {selected.aiSummary && (
                <div className="mt-4 rounded-md bg-secondary/60 p-3 text-sm">
                  <span className="font-medium">AI summary: </span>
                  {selected.aiSummary}
                </div>
              )}

              {canAct && (
                <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      run(() => createTaskFromMessage(selected.id), "task", (id) =>
                        router.push(`/app/tasks?new=${id}`)
                      )
                    }
                  >
                    {busyAction === "task" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ListChecks className="h-3.5 w-3.5" />
                    )}
                    Create task
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pending}
                    onClick={() =>
                      run(() => createQuoteFromMessage(selected.id), "quote", (id) =>
                        router.push(`/app/quotations/${id}`)
                      )
                    }
                  >
                    {busyAction === "quote" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                    Draft quotation
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              Select a message to view it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
