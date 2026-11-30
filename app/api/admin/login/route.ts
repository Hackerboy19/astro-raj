import { NextResponse } from "next/server";
import { adminConfigured, checkCredentials, createSession, destroySession } from "@/lib/admin/auth";
import { rateLimit } from "@/lib/server/rate-limit";

export async function POST(req: Request) {
  const limited = rateLimit(req, "admin-login", 5, 15 * 60_000);
  if (limited) return limited;
  if (!adminConfigured()) return NextResponse.json({ error: "Admin access is not configured (ADMIN_PASSWORD / ADMIN_SESSION_SECRET)." }, { status: 503 });
  const { password, email } = (await req.json().catch(() => ({}))) as { password?: string; email?: string };
  const who = typeof password === "string" ? await checkCredentials(email?.trim() || undefined, password) : null;
  if (!who) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
  }
  await createSession(who.id, who.role);
  return NextResponse.json({ ok: true, role: who.role });
}

export async function DELETE() {
  await destroySession();
  return NextResponse.json({ ok: true });
}
