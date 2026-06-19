import { describe, it, expect } from "vitest";
import { Role } from "@prisma/client";
import { can } from "@/lib/authz";

describe("authorization matrix", () => {
  it("viewer can view inbox but cannot run AI or write", () => {
    expect(can(Role.VIEWER, "inbox.view")).toBe(true);
    expect(can(Role.VIEWER, "ai.run")).toBe(false);
    expect(can(Role.VIEWER, "task.write")).toBe(false);
  });

  it("member can run AI and write tasks/quotes but not manage members", () => {
    expect(can(Role.MEMBER, "ai.run")).toBe(true);
    expect(can(Role.MEMBER, "task.write")).toBe(true);
    expect(can(Role.MEMBER, "member.manage")).toBe(false);
    expect(can(Role.MEMBER, "audit.view")).toBe(false);
  });

  it("admin can manage members and view audit but not company-level actions", () => {
    expect(can(Role.ADMIN, "member.manage")).toBe(true);
    expect(can(Role.ADMIN, "audit.view")).toBe(true);
    expect(can(Role.ADMIN, "company.manage")).toBe(false);
  });

  it("owner can do everything", () => {
    expect(can(Role.OWNER, "company.manage")).toBe(true);
    expect(can(Role.OWNER, "member.manage")).toBe(true);
    expect(can(Role.OWNER, "ai.run")).toBe(true);
  });
});
