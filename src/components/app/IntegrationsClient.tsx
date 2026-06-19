"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Mail, MessageCircle, Hash, Database } from "lucide-react";
import type { Provider } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toggleIntegration } from "@/lib/actions/settings";

export interface IntegrationView {
  provider: Provider;
  status: string;
  isMock: boolean;
}

const meta: Record<Provider, { icon: typeof Mail; label: string; color: string }> = {
  GMAIL: { icon: Mail, label: "Gmail", color: "text-red-600" },
  WHATSAPP: { icon: MessageCircle, label: "WhatsApp", color: "text-green-600" },
  SLACK: { icon: Hash, label: "Slack", color: "text-purple-600" },
  CRM: { icon: Database, label: "CRM (HubSpot)", color: "text-blue-600" },
};

export function IntegrationsClient({
  integrations,
  canManage,
}: {
  integrations: IntegrationView[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {integrations.map((it) => {
        const M = meta[it.provider];
        const connected = it.status === "CONNECTED";
        return (
          <div key={it.provider} className="flex items-center justify-between rounded-lg border p-4">
            <div className="flex items-center gap-3">
              <M.icon className={`h-6 w-6 ${M.color}`} />
              <div>
                <p className="font-medium">{M.label}</p>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <Badge variant={connected ? "success" : "secondary"}>
                    {connected ? "Connected" : "Disconnected"}
                  </Badge>
                  {it.isMock && <Badge variant="outline">Mock</Badge>}
                </div>
              </div>
            </div>
            {canManage && (
              <Button
                variant={connected ? "outline" : "default"}
                size="sm"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    await toggleIntegration(it.provider);
                    router.refresh();
                  })
                }
              >
                {connected ? "Disconnect" : "Connect"}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
