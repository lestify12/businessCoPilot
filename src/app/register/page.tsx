import Link from "next/link";
import { Sparkles } from "lucide-react";
import { RegisterForm } from "./RegisterForm";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2 font-semibold">
          <Sparkles className="h-5 w-5 text-primary" /> Business Copilot
        </Link>
        <div className="rounded-lg border p-6 shadow-sm">
          <h1 className="text-lg font-semibold">Create your workspace</h1>
          <p className="mb-4 text-sm text-muted-foreground">
            You'll be the owner. Mock integrations are connected automatically so
            you can try every feature right away.
          </p>
          <RegisterForm />
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
