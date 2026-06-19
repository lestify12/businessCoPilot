import { getTenantContext, can } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { MembersClient, type MemberView } from "@/components/app/MembersClient";

export default async function MembersPage() {
  const ctx = await getTenantContext();
  const memberships = await prisma.membership.findMany({
    where: { companyId: ctx.companyId },
    include: { user: true },
    orderBy: { createdAt: "asc" },
  });

  const data: MemberView[] = memberships.map((m) => ({
    id: m.id,
    name: m.user.name,
    email: m.user.email,
    role: m.role,
    isSelf: m.userId === ctx.userId,
  }));

  return <MembersClient members={data} canManage={can(ctx.role, "member.manage")} />;
}
