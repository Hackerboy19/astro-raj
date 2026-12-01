import { NextResponse } from "next/server";
import { unsubscribe, verifyUnsubscribe } from "@/lib/server/consent";

/** One-click unsubscribe (RFC 8058 style POST) and form submit from the unsubscribe page. */
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const u = new URL(req.url);
  const e = String(form?.get("e") ?? u.searchParams.get("e") ?? ""), t = String(form?.get("t") ?? u.searchParams.get("t") ?? "");
  if (!e || !verifyUnsubscribe(e, t)) return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  await unsubscribe(e);
  if (form?.get("redirect")) return NextResponse.redirect(new URL(`/unsubscribe?done=1`, req.url), 303);
  return NextResponse.json({ ok: true });
}
