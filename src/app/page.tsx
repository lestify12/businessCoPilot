import Link from "next/link";
import {
  Inbox,
  ListChecks,
  FileText,
  BellRing,
  BookOpen,
  BarChart3,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: Inbox, title: "Unified Inbox", desc: "Gmail, WhatsApp, Slack & CRM messages in one hub with AI triage." },
  { icon: ListChecks, title: "AI Task Creator", desc: "Turn any message into an actionable task in one click." },
  { icon: FileText, title: "Quotation Generator", desc: "Draft itemized quotes from a request, ready to edit and send." },
  { icon: BellRing, title: "Invoice Follow-ups", desc: "AI drafts tone-appropriate reminders for unpaid invoices." },
  { icon: BookOpen, title: "Company Knowledge", desc: "Ask questions and get answers cited from your own documents." },
  { icon: BarChart3, title: "Reports & Analytics", desc: "AI-written weekly summaries with highlights and next actions." },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-semibold">
            <Sparkles className="h-5 w-5 text-primary" />
            Business Copilot
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          <Sparkles className="h-3.5 w-3.5" /> AI Business Operations Copilot
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          The AI assistant that runs your business operations
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">
          Connect your channels and let AI read incoming messages, create tasks,
          generate quotations, chase unpaid invoices, and answer questions from
          your company documents — all in one workspace.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/register">
            <Button size="lg">Start free</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline">Live demo login</Button>
          </Link>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Demo account: <span className="font-mono">owner@acme.test</span> / <span className="font-mono">password123</span>
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-lg border p-6">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <ShieldCheck className="h-4 w-4" />
          Multi-tenant, role-based access, and a full audit trail of every AI action.
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-6 text-center text-xs text-muted-foreground">
          Built as a portfolio project — full-stack + AI automation.
        </div>
      </footer>
    </main>
  );
}
