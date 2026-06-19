"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { addMember, changeMemberRole } from "@/lib/actions/settings";

export interface MemberView {
  id: string;
  name: string | null;
  email: string;
  role: Role;
  isSelf: boolean;
}

const ROLES: Role[] = ["OWNER", "ADMIN", "MEMBER", "VIEWER"];

export function MembersClient({ members, canManage }: { members: MemberView[]; canManage: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      {canManage && (
        <form
          action={async (fd) => {
            await addMember(fd);
            router.refresh();
          }}
          className="flex flex-wrap items-end gap-2 rounded-lg border p-4"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Name</label>
            <Input name="name" placeholder="Jane Doe" className="w-40" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <Input name="email" type="email" required placeholder="jane@company.com" className="w-56" />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Role</label>
            <select name="role" defaultValue="MEMBER" className="h-9 rounded-md border bg-background px-3 text-sm">
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <Button type="submit" size="sm">Add member</Button>
          <p className="w-full text-xs text-muted-foreground">
            New members get the password <span className="font-mono">password123</span> for this demo.
          </p>
        </form>
      )}

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/50 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="px-4 py-2.5">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-medium">
                  {m.name} {m.isSelf && <span className="text-xs text-muted-foreground">(you)</span>}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                <td className="px-4 py-3">
                  {canManage && !m.isSelf ? (
                    <select
                      defaultValue={m.role}
                      disabled={pending}
                      onChange={(e) =>
                        startTransition(async () => {
                          await changeMemberRole(m.id, e.target.value as Role);
                          router.refresh();
                        })
                      }
                      className="rounded border bg-background px-2 py-1 text-xs"
                    >
                      {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  ) : (
                    <Badge variant="secondary">{m.role}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
