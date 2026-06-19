import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Business Copilot — AI Operations Assistant",
  description:
    "Connect your inbox, WhatsApp, Slack and CRM. AI reads business messages, creates tasks, drafts quotations, chases invoices, and answers questions from your documents.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
