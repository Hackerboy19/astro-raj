import { NextResponse } from "next/server";
import { z } from "zod";
import { accountsEnabled, createLoginToken } from "@/lib/server/customer-auth";
import { emailEnabled, notify } from "@/lib/server/notify";
import { rateLimit } from "@/lib/server/rate-limit";
import { absoluteUrl } from "@/lib/format";
import { db } from "@/lib/server/db";

export async function POST(req: Request) {
  const limited = rateLimit(req, "account-login", 5, 15 * 60_000);
  if (limited) return limited;
  const p = z.object({ email: z.string().trim().toLowerCase().email() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Enter a valid email" }, { status: 422 });
  if (!accountsEnabled() || !db() || !emailEnabled()) return NextResponse.json({ error: "Account sign-in is being set up. Please WhatsApp us for access to your reports or courses." }, { status: 503 });
  const token = await createLoginToken(p.data.email);
  await notify("enquiry", { id: "Sign-in", email: p.data.email, name: "Seeker", title: "Your Astro Raj sign-in link", rows: [["Sign in", absoluteUrl(`/api/account/verify?token=${token}`)]],
    customerFooter: "This link works once and expires in 20 minutes. If you did not request it, you can ignore this email." }).catch(() => {});
  // Same response whether or not the email has purchases (no account enumeration).
  return NextResponse.json({ ok: true });
}
