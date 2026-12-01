import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { runDaily } from "@/lib/server/automation";

export const maxDuration = 60;

/** Vercel Cron (vercel.json) calls this daily with `Authorization: Bearer $CRON_SECRET`. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const got = req.headers.get("authorization") ?? "";
  const want = `Bearer ${secret}`;
  if (!secret || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ ok: true, result: await runDaily() });
}
