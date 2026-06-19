import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export { can, authorize, ForbiddenError, type Action } from "@/lib/authz";

export interface TenantContext {
  userId: string;
  userName: string | null;
  userEmail: string;
  companyId: string;
  companyName: string;
  role: Role;
}

/**
 * Resolves the authenticated user's tenant context from the session.
 * companyId is ALWAYS derived from the session/DB, never from client input.
 * Redirects to /login or /onboarding when prerequisites are missing.
 */
export async function getTenantContext(): Promise<TenantContext> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const membership = await prisma.membership.findFirst({
    where: { userId: session.user.id, status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: { company: true, user: true },
  });

  if (!membership) redirect("/onboarding");

  return {
    userId: membership.userId,
    userName: membership.user.name,
    userEmail: membership.user.email,
    companyId: membership.companyId,
    companyName: membership.company.name,
    role: membership.role,
  };
}

