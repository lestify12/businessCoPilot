import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";

const tabs = [
  { href: "/app/settings/members", label: "Members" },
  { href: "/app/settings/integrations", label: "Integrations" },
  { href: "/app/settings/audit", label: "Audit log" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <PageHeader title="Settings" description="Manage your team, integrations, and activity history." />
      <nav className="mb-6 flex gap-2 border-b">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="border-b-2 border-transparent px-3 pb-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
