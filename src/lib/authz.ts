import { Role } from "@prisma/client";

// Authorization: action -> minimum role. Higher rank = more privilege.
// Pure module (no Next/next-auth imports) so it is trivially unit-testable.

const ROLE_RANK: Record<Role, number> = {
  VIEWER: 0,
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export type Action =
  | "inbox.view"
  | "ai.run"
  | "task.write"
  | "quotation.write"
  | "invoice.write"
  | "followup.send"
  | "knowledge.ask"
  | "knowledge.manage"
  | "report.generate"
  | "integration.manage"
  | "member.manage"
  | "audit.view"
  | "company.manage";

const ACTION_MIN_ROLE: Record<Action, Role> = {
  "inbox.view": Role.VIEWER,
  "ai.run": Role.MEMBER,
  "task.write": Role.MEMBER,
  "quotation.write": Role.MEMBER,
  "invoice.write": Role.MEMBER,
  "followup.send": Role.MEMBER,
  "knowledge.ask": Role.MEMBER,
  "knowledge.manage": Role.ADMIN,
  "report.generate": Role.MEMBER,
  "integration.manage": Role.ADMIN,
  "member.manage": Role.ADMIN,
  "audit.view": Role.ADMIN,
  "company.manage": Role.OWNER,
};

export function can(role: Role, action: Action): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[ACTION_MIN_ROLE[action]];
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * Throws if the role cannot perform the action. Use in API routes / server
 * actions. The server is the source of truth — UI gating is cosmetic only.
 */
export function authorize(role: Role, action: Action): void {
  if (!can(role, action)) {
    throw new ForbiddenError(`Role ${role} cannot perform ${action}`);
  }
}
