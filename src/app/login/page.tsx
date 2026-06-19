import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { signIn } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  async function login(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: "/app",
      });
    } catch (err) {
      // next-auth throws a redirect on success; rethrow it.
      if (err instanceof Error && err.message === "NEXT_REDIRECT") throw err;
      if ((err as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw err;
      redirect("/login?error=1");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-semibold">
          <Sparkles className="h-5 w-5 text-primary" /> Business Copilot
        </Link>
        <div className="rounded-lg border p-6 shadow-sm">
          <h1 className="text-lg font-semibold">Sign in</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            Welcome back. Demo: owner@acme.test / password123
          </p>
          {error && (
            <p className="mb-3 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Invalid email or password.
            </p>
          )}
          <form action={login} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required defaultValue="owner@acme.test" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required defaultValue="password123" />
            </div>
            <Button type="submit" className="w-full">Sign in</Button>
          </form>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          No account?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
