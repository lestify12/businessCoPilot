import { Provider } from "@prisma/client";

export interface NormalizedMessage {
  externalId: string;
  sender: string;
  subject?: string;
  body: string;
}

/**
 * Provider interface — mock and real implementations are interchangeable.
 * MVP ships mock providers; a real Slack/Gmail provider can drop in behind
 * this same interface in the advanced phase without touching callers.
 */
export interface MessageProvider {
  provider: Provider;
  listMessages(): Promise<NormalizedMessage[]>;
  sendMessage(to: string, body: string): Promise<void>;
}

// Realistic sample messages per provider, used to "simulate" inbound traffic.
const SAMPLES: Record<Provider, NormalizedMessage[]> = {
  GMAIL: [
    {
      externalId: "gm-1",
      sender: "rachel@brightlabs.io",
      subject: "Quote for 50 branded notebooks",
      body: "Hi, we'd like a quotation for 50 custom-branded A5 notebooks with our logo, delivered by end of month. Can you send pricing? Thanks, Rachel",
    },
    {
      externalId: "gm-2",
      sender: "supplier@inkco.com",
      subject: "Re: Restock order",
      body: "Please follow up with our warehouse by Friday to confirm the restock quantities for the Q3 order.",
    },
  ],
  WHATSAPP: [
    {
      externalId: "wa-1",
      sender: "+1 415 555 0132",
      body: "Hey! Urgent — how much for 200 t-shirts, screen printed, 2 colors? Need it asap for an event next week.",
    },
    {
      externalId: "wa-2",
      sender: "+1 415 555 0199",
      body: "Hi, just checking on invoice INV-1004, is it still outstanding? Want to settle it.",
    },
  ],
  SLACK: [
    {
      externalId: "sl-1",
      sender: "@maria (Sales)",
      body: "Can someone create a task to prepare the proposal deck for the Acme account before Thursday?",
    },
    {
      externalId: "sl-2",
      sender: "@dev-ops",
      body: "What is our refund policy for enterprise customers? A client is asking.",
    },
  ],
  CRM: [
    {
      externalId: "crm-1",
      sender: "HubSpot · Deal: Northwind Co",
      subject: "New inbound lead",
      body: "Northwind Co requested a quote for an annual support package. Budget approx $12,000. Wants a proposal this week.",
    },
  ],
};

class MockProvider implements MessageProvider {
  constructor(public provider: Provider) {}

  async listMessages(): Promise<NormalizedMessage[]> {
    return SAMPLES[this.provider];
  }

  /** Pick one sample at random, with a unique id, for "simulate new message". */
  async simulateOne(): Promise<NormalizedMessage> {
    const pool = SAMPLES[this.provider];
    const base = pool[Math.floor(Math.random() * pool.length)];
    return { ...base, externalId: `${base.externalId}-${Date.now()}` };
  }

  async sendMessage(to: string, body: string): Promise<void> {
    // Mock send — logs only. Real providers POST to their APIs here.
    console.log(`[mock:${this.provider}] send to ${to}: ${body.slice(0, 60)}...`);
  }
}

export function getProvider(provider: Provider): MockProvider {
  return new MockProvider(provider);
}

export const ALL_PROVIDERS: Provider[] = ["GMAIL", "WHATSAPP", "SLACK", "CRM"];
