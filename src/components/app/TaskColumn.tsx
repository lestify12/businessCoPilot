"use client";

import { useTransition } from "react";
import { Sparkles } from "lucide-react";
import type { TaskStatus } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { formatDate } from "@/lib/utils";

export interface TaskCard {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: string;
  dueDate: string | null;
  createdByAi: boolean;
}

const STATUSES: { key: TaskStatus; label: string }[] = [
  { key: "TODO", label: "To do" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "DONE", label: "Done" },
];

const priorityVariant: Record<string, "destructive" | "warning" | "secondary"> = {
  HIGH: "destructive",
  MEDIUM: "warning",
  LOW: "secondary",
};

export function TaskBoard({ tasks, canWrite }: { tasks: TaskCard[]; canWrite: boolean }) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUSES.map((col) => {
        const items = tasks.filter((t) => t.status === col.key);
        return (
          <div key={col.key} className="rounded-lg border bg-secondary/20 p-3">
            <div className="mb-3 flex items-center justify-between px-1">
              <h3 className="text-sm font-semibold">{col.label}</h3>
              <span className="text-xs text-muted-foreground">{items.length}</span>
            </div>
            <div className="space-y-2">
              {items.map((t) => (
                <div key={t.id} className="rounded-md border bg-background p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{t.title}</p>
                    {t.createdByAi && (
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                    )}
                  </div>
                  {t.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.description}</p>
                  )}
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={priorityVariant[t.priority] ?? "secondary"}>{t.priority}</Badge>
                      {t.dueDate && (
                        <span className="text-xs text-muted-foreground">{formatDate(t.dueDate)}</span>
                      )}
                    </div>
                    {canWrite && (
                      <select
                        className="rounded border bg-background px-1 py-0.5 text-xs"
                        defaultValue={t.status}
                        disabled={pending}
                        onChange={(e) =>
                          startTransition(() =>
                            updateTaskStatus(t.id, e.target.value as TaskStatus)
                          )
                        }
                      >
                        {STATUSES.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              ))}
              {items.length === 0 && (
                <p className="px-1 py-4 text-center text-xs text-muted-foreground">No tasks</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
