"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  companyName: z.string().min(1),
});

export type RegisterState = { error?: string } | undefined;

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "company"
  );
}

export async function registerUser(
  _prev: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    companyName: formData.get("companyName"),
  });

  if (!parsed.success) {
    return { error: "Please fill in all fields (password min 8 chars)." };
  }

  const { name, email, password, companyName } = parsed.data;
  const lowerEmail = email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email: lowerEmail } });
  if (existing) return { error: "An account with that email already exists." };

  const passwordHash = await bcrypt.hash(password, 10);

  // Ensure a unique slug.
  let slug = slugify(companyName);
  let suffix = 1;
  while (await prisma.company.findUnique({ where: { slug } })) {
    slug = `${slugify(companyName)}-${suffix++}`;
  }

  const company = await prisma.company.create({
    data: {
      name: companyName,
      slug,
      memberships: {
        create: {
          role: "OWNER",
          status: "ACTIVE",
          user: { create: { name, email: lowerEmail, passwordHash } },
        },
      },
      integrations: {
        create: [
          { provider: "GMAIL", isMock: true },
          { provider: "WHATSAPP", isMock: true },
          { provider: "SLACK", isMock: true },
          { provider: "CRM", isMock: true },
        ],
      },
    },
  });

  await logAudit({
    companyId: company.id,
    actorLabel: name,
    action: "company.created",
    entityType: "Company",
    entityId: company.id,
  });

  return undefined;
}
