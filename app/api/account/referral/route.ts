import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { getContent } from "@/lib/server/content-store";

/** Creates the signed-in customer's personal referral code (programme rules are set in Admin → Website content). */
export async function POST() {
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const prog = await getContent("referralProgram");
  if (!prog.enabled) return NextResponse.json({ error: "The referral programme is not active" }, { status: 404 });
  const sql = db()!;
  const [existing] = await sql<{ code: string }[]>`select code from coupons where referrer_email = ${email} and active limit 1`;
  if (existing) return NextResponse.json({ code: existing.code });
  const [c] = await sql<{ name: string }[]>`select name from customers where email = ${email}`;
  const base = (c?.name ?? email).replace(/[^A-Za-z]/g, "").slice(0, 6).toUpperCase() || "FRIEND";
  const code = `${base}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  await sql`insert into coupons (code, type, value, applies_to, referrer_email, referrer_name) values (${code}, 'percent', ${prog.percent}, ${prog.appliesTo}, ${email}, ${c?.name ?? null})`;
  return NextResponse.json({ code });
}
