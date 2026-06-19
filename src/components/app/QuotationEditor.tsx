"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Send, Save, Receipt, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { saveQuotation, sendQuotation, convertToInvoice } from "@/lib/actions/quotations";

interface Line {
  description: string;
  qty: number;
  unitPrice: number;
}

export interface QuotationData {
  id: string;
  status: string;
  customerName: string;
  customerEmail: string;
  currency: string;
  taxRate: number;
  notes: string;
  lineItems: Line[];
}

export function QuotationEditor({ quote, canWrite }: { quote: QuotationData; canWrite: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState(quote);

  const subtotal = form.lineItems.reduce((s, li) => s + li.qty * li.unitPrice, 0);
  const tax = subtotal * form.taxRate;
  const total = subtotal + tax;

  function updateLine(i: number, patch: Partial<Line>) {
    setForm((f) => ({
      ...f,
      lineItems: f.lineItems.map((li, idx) => (idx === i ? { ...li, ...patch } : li)),
    }));
  }

  function action(fn: () => Promise<unknown>, label: string, after?: (r: unknown) => void) {
    setBusy(label);
    startTransition(async () => {
      const r = await fn();
      setBusy(null);
      if (after) after(r);
      else router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Customer name</Label>
            <Input
              value={form.customerName}
              disabled={!canWrite}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label>Customer email</Label>
            <Input
              value={form.customerEmail}
              disabled={!canWrite}
              placeholder="customer@example.com"
              onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
            />
          </div>
        </div>

        <div className="rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">Description</th>
                <th className="w-16 px-3 py-2">Qty</th>
                <th className="w-28 px-3 py-2">Unit</th>
                <th className="w-28 px-3 py-2 text-right">Total</th>
                {canWrite && <th className="w-10" />}
              </tr>
            </thead>
            <tbody className="divide-y">
              {form.lineItems.map((li, i) => (
                <tr key={i}>
                  <td className="px-3 py-2">
                    <Input
                      value={li.description}
                      disabled={!canWrite}
                      onChange={(e) => updateLine(i, { description: e.target.value })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      value={li.qty}
                      disabled={!canWrite}
                      onChange={(e) => updateLine(i, { qty: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Input
                      type="number"
                      value={li.unitPrice}
                      disabled={!canWrite}
                      onChange={(e) => updateLine(i, { unitPrice: Number(e.target.value) })}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatCurrency(li.qty * li.unitPrice, form.currency)}
                  </td>
                  {canWrite && (
                    <td className="px-2">
                      <button
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            lineItems: f.lineItems.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {canWrite && (
            <button
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  lineItems: [...f.lineItems, { description: "", qty: 1, unitPrice: 0 }],
                }))
              }
              className="flex w-full items-center justify-center gap-1 border-t py-2 text-sm text-muted-foreground hover:bg-accent/30"
            >
              <Plus className="h-4 w-4" /> Add line item
            </button>
          )}
        </div>

        <div className="space-y-1">
          <Label>Notes</Label>
          <Textarea
            value={form.notes}
            disabled={!canWrite}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg border p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Status</span>
            <Badge variant="info">{form.status}</Badge>
          </div>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(subtotal, form.currency)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Tax rate</span>
              <input
                type="number"
                step="0.01"
                value={form.taxRate}
                disabled={!canWrite}
                onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                className="w-20 rounded border bg-background px-2 py-0.5 text-right text-sm"
              />
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>{formatCurrency(tax, form.currency)}</span>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
              <span>Total</span>
              <span>{formatCurrency(total, form.currency)}</span>
            </div>
          </div>
        </div>

        {canWrite && (
          <div className="space-y-2">
            <Button
              className="w-full"
              variant="outline"
              disabled={pending}
              onClick={() =>
                action(
                  () =>
                    saveQuotation(form.id, {
                      customerName: form.customerName,
                      customerEmail: form.customerEmail,
                      currency: form.currency,
                      taxRate: form.taxRate,
                      notes: form.notes,
                      lineItems: form.lineItems,
                    }),
                  "save"
                )
              }
            >
              {busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save changes
            </Button>
            <Button
              className="w-full"
              disabled={pending}
              onClick={() => action(() => sendQuotation(form.id), "send")}
            >
              {busy === "send" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send to customer
            </Button>
            <Button
              className="w-full"
              variant="secondary"
              disabled={pending}
              onClick={() =>
                action(() => convertToInvoice(form.id), "invoice", (r) => {
                  if (typeof r === "string") router.push(`/app/invoices`);
                })
              }
            >
              {busy === "invoice" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}
              Convert to invoice
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
