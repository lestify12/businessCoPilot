import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { logAudit } from "@/lib/audit";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  // If they already have a workspace, send them in.
  const existing = await prisma.membership.findFirst({
    where: { userId: session.user.id, status: "ACTIVE" },
  });
  if (existing) redirect("/app");

  async function createWorkspace(formData: FormData) {
    "use server";
    const s = await auth();
    if (!s?.user?.id) redirect("/login");

    const name = String(formData.get("companyName") ?? "").trim();
    if (!name) return;

    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "company";
    let slug = base;
    let i = 1;
    while (await prisma.company.findUnique({ where: { slug } })) slug = `${base}-${i++}`;

    const company = await prisma.company.create({
      data: {
        name,
        slug,
        memberships: { create: { userId: s.user.id, role: "OWNER", status: "ACTIVE" } },
        integrations: {
          create: [
            { provider: "GMAIL" },
            { provider: "WHATSAPP" },
            { provider: "SLACK" },
            { provider: "CRM" },
          ],
        },
      },
    });
    await logAudit({ companyId: company.id, action: "company.created", actorId: s.user.id });
    redirect("/app");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-lg border p-6 shadow-sm">
        <h1 className="text-lg font-semibold">Create your workspace</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Name your company to get started. Mock integrations are connected
          automatically.
        </p>
        <form action={createWorkspace} className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="companyName">Company name</Label>
            <Input id="companyName" name="companyName" required />
          </div>
          <Button type="submit" className="w-full">Continue</Button>
        </form>
      </div>
    </main>
  );
}
