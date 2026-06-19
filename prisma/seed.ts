import { PrismaClient, Provider, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { chunkText, embedText } from "../src/lib/ai/embeddings";
import { heuristicTriage } from "../src/lib/ai/agents/triage";

const prisma = new PrismaClient();

const DOCS = [
  {
    title: "Refund Policy",
    content: `Refund Policy

Standard customers may request a full refund within 14 days of purchase, no questions asked. After 14 days, refunds are prorated based on usage.

Enterprise customers are covered by a 30-day money-back guarantee. Refunds for annual enterprise contracts are handled by the account manager and require written notice.

Shipping fees on physical goods are non-refundable unless the item arrived damaged.`,
  },
  {
    title: "Product Pricing",
    content: `Product Pricing (USD)

Custom branded A5 notebooks: 12.00 each. Bulk discount of 15% applies for orders of 100 units or more.

Screen-printed t-shirts: 9.50 each for a single color, 11.00 each for two colors. Setup fee of 40.00 per design.

Annual support package: 12,000.00 per year, includes priority support and quarterly reviews.`,
  },
  {
    title: "Support SLA",
    content: `Support SLA

Standard plan: responses within 24 business hours.
Enterprise plan: responses within 4 business hours, with a dedicated Slack channel and a named account manager.

Critical outages are acknowledged within 1 hour, 24/7, for enterprise customers.`,
  },
];

const MESSAGES: { provider: Provider; sender: string; subject?: string; body: string }[] = [
  {
    provider: "GMAIL",
    sender: "rachel@brightlabs.io",
    subject: "Quote for 50 branded notebooks",
    body: "Hi, we'd like a quotation for 50 custom-branded A5 notebooks with our logo, delivered by end of month. Can you send pricing? Thanks, Rachel",
  },
  {
    provider: "WHATSAPP",
    sender: "+1 415 555 0132",
    body: "Hey! Urgent — how much for 200 t-shirts, screen printed, 2 colors? Need it asap for an event next week.",
  },
  {
    provider: "SLACK",
    sender: "@maria (Sales)",
    body: "Can someone create a task to prepare the proposal deck for the Acme account before Thursday?",
  },
  {
    provider: "CRM",
    sender: "HubSpot · Deal: Northwind Co",
    subject: "New inbound lead",
    body: "Northwind Co requested a quote for an annual support package. Budget approx $12,000. Wants a proposal this week.",
  },
];

const priorityMap = { low: "LOW", medium: "MEDIUM", high: "HIGH" } as const;

async function main() {
  console.log("Seeding…");

  // Clean slate for the demo company.
  const existing = await prisma.company.findUnique({ where: { slug: "acme-studio" } });
  if (existing) {
    await prisma.company.delete({ where: { id: existing.id } });
  }

  const passwordHash = await bcrypt.hash("password123", 10);

  const company = await prisma.company.create({
    data: {
      name: "Acme Studio",
      slug: "acme-studio",
      plan: "pro",
      integrations: {
        create: [
          { provider: "GMAIL" },
          { provider: "WHATSAPP" },
          { provider: "SLACK" },
          { provider: "CRM" },
        ],
      },
    },
    include: { integrations: true },
  });

  // Team members across all four roles.
  const team: { email: string; name: string; role: Role }[] = [
    { email: "owner@acme.test", name: "Olivia Owner", role: "OWNER" },
    { email: "admin@acme.test", name: "Adam Admin", role: "ADMIN" },
    { email: "member@acme.test", name: "Mary Member", role: "MEMBER" },
    { email: "viewer@acme.test", name: "Victor Viewer", role: "VIEWER" },
  ];
  for (const t of team) {
    await prisma.user.create({
      data: {
        email: t.email,
        name: t.name,
        passwordHash,
        memberships: { create: { companyId: company.id, role: t.role, status: "ACTIVE" } },
      },
    });
  }

  // Triaged inbox messages.
  const integrationByProvider = new Map(company.integrations.map((i) => [i.provider, i.id]));
  for (const m of MESSAGES) {
    const triage = heuristicTriage(m.body);
    await prisma.message.create({
      data: {
        companyId: company.id,
        integrationId: integrationByProvider.get(m.provider)!,
        provider: m.provider,
        sender: m.sender,
        subject: m.subject,
        body: m.body,
        aiIntent: triage.intent,
        aiUrgency: priorityMap[triage.urgency],
        aiCategory: triage.category,
        aiSummary: triage.summary,
        raw: { suggestedActions: triage.suggestedActions, entities: triage.extractedEntities },
      },
    });
  }

  // Tasks.
  await prisma.task.createMany({
    data: [
      {
        companyId: company.id,
        title: "Prepare proposal deck for Acme account",
        description: "Build the proposal deck before Thursday for the Acme opportunity.",
        priority: "HIGH",
        status: "TODO",
        createdByAi: true,
      },
      {
        companyId: company.id,
        title: "Confirm restock quantities with warehouse",
        description: "Follow up with the warehouse on Q3 restock quantities.",
        priority: "MEDIUM",
        status: "IN_PROGRESS",
        createdByAi: true,
      },
      {
        companyId: company.id,
        title: "Send onboarding kit to new client",
        priority: "LOW",
        status: "DONE",
      },
    ],
  });

  // A quotation with line items.
  await prisma.quotation.create({
    data: {
      companyId: company.id,
      customerName: "BrightLabs",
      customerEmail: "rachel@brightlabs.io",
      status: "SENT",
      currency: "USD",
      taxRate: 0.1,
      subtotal: 510,
      tax: 51,
      total: 561,
      createdByAi: true,
      notes: "15% bulk discount applied for 50+ units.",
      lineItems: {
        create: [{ description: "Custom branded A5 notebooks", qty: 50, unitPrice: 10.2, lineTotal: 510 }],
      },
    },
  });

  // Invoices: one overdue, one paid.
  const overdueDue = new Date();
  overdueDue.setDate(overdueDue.getDate() - 12);
  const paidDue = new Date();
  paidDue.setDate(paidDue.getDate() - 3);

  await prisma.invoice.create({
    data: {
      companyId: company.id,
      number: "INV-1004",
      customerName: "Northwind Co",
      customerEmail: "ap@northwind.co",
      amount: 12000,
      currency: "USD",
      status: "OVERDUE",
      dueDate: overdueDue,
    },
  });
  await prisma.invoice.create({
    data: {
      companyId: company.id,
      number: "INV-1003",
      customerName: "BrightLabs",
      customerEmail: "rachel@brightlabs.io",
      amount: 561,
      currency: "USD",
      status: "PAID",
      dueDate: paidDue,
    },
  });

  // Knowledge base documents with embedded chunks.
  for (const doc of DOCS) {
    const chunks = chunkText(doc.content);
    await prisma.document.create({
      data: {
        companyId: company.id,
        title: doc.title,
        mimeType: "text/plain",
        status: "READY",
        chunks: {
          create: chunks.map((c) => ({
            companyId: company.id,
            content: c,
            embedding: embedText(c),
          })),
        },
      },
    });
  }

  await prisma.auditLog.create({
    data: { companyId: company.id, actorLabel: "system", action: "company.seeded" },
  });

  console.log("Seed complete.");
  console.log("Login: owner@acme.test / password123 (also admin@, member@, viewer@)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
