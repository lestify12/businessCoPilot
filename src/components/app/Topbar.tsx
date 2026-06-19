import { signOut } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Topbar({
  companyName,
  userName,
  role,
}: {
  companyName: string;
  userName: string | null;
  role: string;
}) {
  return (
    <header className="flex h-14 items-center justify-between border-b px-6">
      <div className="font-medium">{companyName}</div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">{userName}</span>
        <Badge variant="secondary">{role}</Badge>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/login" });
          }}
        >
          <Button variant="outline" size="sm" type="submit">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
