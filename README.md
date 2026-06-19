# Business Copilot — AI Business Operations Assistant

A portfolio-grade SaaS web app that demonstrates practical **AI automation**, **business-workflow automation**, **multi-channel integrations**, and **end-to-end full-stack engineering**.

A company connects its channels (Gmail, WhatsApp, Slack, CRM). The AI reads incoming business messages, understands intent, and acts: it **triages the inbox**, **creates tasks**, **generates quotations**, **chases unpaid invoices**, **answers questions from company documents (RAG)**, and **writes weekly reports** — all behind multi-tenant auth, role-based permissions, and a full audit trail.

> **Works with zero API keys.** Every AI agent has a deterministic fallback, so the entire app is fully demoable out of the box. Add an `ANTHROPIC_API_KEY` to switch on real Claude-powered reasoning.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, server actions) + TypeScript |
| UI | Tailwind CSS + shadcn-style components, lucide-react icons |
| Auth | Auth.js (NextAuth v5), credentials + JWT sessions |
| Database | PostgreSQL + Prisma ORM |
| AI | Anthropic Claude (`@anthropic-ai/sdk`) with Zod-validated structured output |
| RAG | Self-contained local embeddings + cosine similarity (pgvector-ready) |
| Email | Resend (graceful console fallback when unconfigured) |
| Testing / CI | Vitest + GitHub Actions (lint, typecheck, test) |

---

## Features (modules)

1. **Authentication & company workspace** — register creates a tenant with mock integrations pre-connected.
2. **Dashboard** — KPIs (unread / open tasks / pending quotes / overdue invoices) + recent AI activity.
3. **Inbox Hub** — unified Gmail/WhatsApp/Slack/CRM messages, AI-triaged, with one-click actions. "Simulate inbound" makes live demos feel real.
4. **AI Task Creator** — turns a message into a structured task.
5. **AI Quotation Generator** — drafts an itemized quote; edit → send → convert to invoice.
6. **Invoice Follow-up Assistant** — AI drafts tone-appropriate reminders for overdue invoices; approve & send.
7. **Company Knowledge Base (RAG)** — ingest documents, ask questions, get answers **with citations**.
8. **Reports & Analytics** — AI-written weekly executive summaries with highlights + recommendations.
9. **Roles & permissions** — Owner / Admin / Member / Viewer, enforced server-side.
10. **Audit logs & AI run history** — every state change and AI call is recorded (model, tokens, latency).

---

## Architecture highlights

- **Multi-tenant by `companyId`**, always derived from the session — never from client input (`src/lib/tenant.ts`).
- **Pure authorization matrix** (`src/lib/authz.ts`): `action → minimum role`, unit-tested independently of Next.
- **One AI choke point** (`src/lib/ai/runAgent.ts`): calls Claude, validates output with Zod, retries on bad JSON, logs every run to `AiRun`. Makes AI features demo-safe and observable.
- **Swappable integrations** (`src/lib/integrations/providers.ts`): a `MessageProvider` interface with mock implementations today; a real Slack/Gmail OAuth provider drops in behind the same interface with no caller changes.

---

## Getting started

### Prerequisites
- Node 22+
- PostgreSQL 14+ (local, Docker, or Neon/Supabase)

### Setup
```bash
npm install
cp .env.example .env          # then edit DATABASE_URL and AUTH_SECRET
npx prisma db push            # create tables
npm run db:seed               # load the demo company + data
npm run dev                   # http://localhost:3000
```

Generate an auth secret with `npx auth secret` (or any long random string).

### Demo logins (seeded)
| Email | Role |
|---|---|
| `owner@acme.test` | Owner |
| `admin@acme.test` | Admin |
| `member@acme.test` | Member |
| `viewer@acme.test` | Viewer |

Password for all: **`password123`**

---

## Demo script (what to show)

1. **Message → money:** Inbox → *Simulate inbound · WhatsApp* → AI tags it `quote_request` → **Draft quotation** → edit → **Send** → **Convert to invoice**.
2. **Task from a message:** open the Slack message → **Create task** → see it on the Tasks board (marked AI-created).
3. **Invoice rescue:** Invoices → overdue `INV-1004` → **Draft follow-up** → **Approve & send**.
4. **Ask the company brain:** Knowledge → ask *"What is our refund policy?"* → cited answer.
5. **Monday report:** Reports → **Generate weekly report** → AI summary + recommendations.
6. **Governance:** Settings → Audit → every human + AI action, with AI run tokens/latency.
7. **Roles:** sign in as `viewer@acme.test` → AI action buttons are gone and the audit log is blocked server-side.

---

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (`prisma generate` + `next build`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit tests |
| `npm run db:push` / `db:seed` / `db:studio` | Prisma helpers |

---

## Configuration

| Env var | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `AUTH_SECRET` | yes | Auth.js session secret |
| `ANTHROPIC_API_KEY` | no | Enables real Claude reasoning; omit to use deterministic fallbacks |
| `CLAUDE_MODEL_SMART` / `CLAUDE_MODEL_FAST` | no | Model overrides |
| `RESEND_API_KEY` / `EMAIL_FROM` | no | Real email send; otherwise logged to console |

---

## Upgrade paths (documented for reviewers)

- **Real embeddings + pgvector:** swap `embedText()` in `src/lib/ai/embeddings.ts` for a provider (Voyage/OpenAI) and move `DocumentChunk.embedding` to a `vector` column with an ivfflat index.
- **Real integrations:** implement `MessageProvider` for Slack (OAuth + Events API) or Gmail (Google OAuth + Gmail API).
- **Background jobs:** schedule invoice follow-ups and weekly reports with Inngest or Vercel Cron.

See `docs/DEVELOPMENT_PLAN.md` for the full roadmap, data model, and phased build plan.
