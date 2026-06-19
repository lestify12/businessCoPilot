"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, Trash2, Send, Loader2, Plus, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { addDocument, deleteDocument, askKnowledge, type AskResult } from "@/lib/actions/knowledge";

export interface DocView {
  id: string;
  title: string;
  status: string;
  chunkCount: number;
}

export function KnowledgeClient({
  documents,
  canManage,
}: {
  documents: DocView[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<AskResult | null>(null);

  function submitDoc() {
    startTransition(async () => {
      await addDocument(title, content);
      setTitle("");
      setContent("");
      setShowAdd(false);
      router.refresh();
    });
  }

  async function ask() {
    if (!question.trim()) return;
    setAsking(true);
    setAnswer(null);
    const res = await askKnowledge(question);
    setAnswer(res);
    setAsking(false);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Documents ({documents.length})</h3>
          {canManage && (
            <Button size="sm" variant="outline" onClick={() => setShowAdd((s) => !s)}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          )}
        </div>

        {showAdd && canManage && (
          <div className="space-y-2 rounded-lg border p-3">
            <div className="space-y-1">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Refund Policy" />
            </div>
            <div className="space-y-1">
              <Label>Content</Label>
              <Textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste document text here…"
              />
            </div>
            <Button size="sm" disabled={pending} onClick={submitDoc}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Ingest document
            </Button>
          </div>
        )}

        {documents.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            No documents yet. Add company policies, pricing, or FAQs so AI can answer from them.
          </p>
        ) : (
          documents.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{d.title}</p>
                  <p className="text-xs text-muted-foreground">{d.chunkCount} chunks</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">{d.status}</Badge>
                {canManage && (
                  <button
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => startTransition(async () => { await deleteDocument(d.id); router.refresh(); })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="rounded-lg border p-4">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <BookOpen className="h-4 w-4 text-primary" /> Ask the company knowledge base
        </h3>
        <div className="flex gap-2">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && ask()}
            placeholder="e.g. What is our refund policy?"
          />
          <Button onClick={ask} disabled={asking}>
            {asking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>

        {answer && (
          <div className="mt-4 space-y-3">
            <div className="rounded-md bg-secondary/50 p-3 text-sm">{answer.answer}</div>
            {answer.citations.length > 0 && (
              <div>
                <p className="mb-1 text-xs font-medium text-muted-foreground">Sources</p>
                <div className="flex flex-wrap gap-1.5">
                  {answer.citations.map((c, i) => (
                    <Badge key={i} variant="info">{c.documentTitle}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
