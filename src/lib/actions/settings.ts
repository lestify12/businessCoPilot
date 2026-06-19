"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { Role, Provider, IntegrationStatus } from "@prisma/client";
import { getTenantContext, authorize } from "@/lib/tenant";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

/**
 * Add a teammate. For the MVP this creates the user directly with a default
 * password so the roles demo works without an email server. Upgrade path:
 * issue an Invitation token and email an accept link.
 */
export async function addMember(formData: FormData) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "member.manage");

  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const name = String(formData.get("name") ?? "").trim();
  const role = (String(formData.get("role") ?? "MEMBER")) as Role;
  if (!email) return;

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: { email, name: name || email, passwordHash: await bcrypt.hash("password123", 10) },
    });
  }

  await prisma.membership.upsert({
    where: { userId_companyId: { userId: user.id, companyId: ctx.companyId } },
    update: { role, status: "ACTIVE" },
    create: { userId: user.id, companyId: ctx.companyId, role, status: "ACTIVE" },
  });

  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "member.added",
    metadata: { email, role },
  });
  revalidatePath("/app/settings/members");
}

export async function changeMemberRole(membershipId: string, role: Role) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "member.manage");

  const membership = await prisma.membership.findFirst({
    where: { id: membershipId, companyId: ctx.companyId },
  });
  if (!membership) throw new Error("Membership not found");
  // Don't allow demoting the last owner.
  if (membership.role === "OWNER" && role !== "OWNER") {
    const owners = await prisma.membership.count({
      where: { companyId: ctx.companyId, role: "OWNER" },
    });
    if (owners <= 1) throw new Error("Cannot remove the last owner");
  }

  await prisma.membership.update({ where: { id: membershipId }, data: { role } });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "member.role_changed",
    metadata: { membershipId, role },
  });
  revalidatePath("/app/settings/members");
}

export async function toggleIntegration(provider: Provider) {
  const ctx = await getTenantContext();
  authorize(ctx.role, "integration.manage");

  const integration = await prisma.integration.findUnique({
    where: { companyId_provider: { companyId: ctx.companyId, provider } },
  });
  if (!integration) return;

  const next: IntegrationStatus =
    integration.status === "CONNECTED" ? "DISCONNECTED" : "CONNECTED";
  await prisma.integration.update({ where: { id: integration.id }, data: { status: next } });
  await logAudit({
    companyId: ctx.companyId,
    actorId: ctx.userId,
    actorLabel: ctx.userName ?? "user",
    action: "integration.toggled",
    metadata: { provider, status: next },
  });
  revalidatePath("/app/settings/integrations");
}
