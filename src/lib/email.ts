// Email send with graceful fallback: uses Resend when RESEND_API_KEY is set,
// otherwise logs to the console so demos work with no email provider.

interface SendArgs {
  to: string;
  subject: string;
  body: string;
}

export async function sendEmail({ to, subject, body }: SendArgs): Promise<{ delivered: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "Business Copilot <onboarding@resend.dev>";

  if (!apiKey) {
    console.log(`[email:mock] to=${to} subject="${subject}"\n${body}`);
    return { delivered: false };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, text: body }),
  });

  return { delivered: res.ok };
}
