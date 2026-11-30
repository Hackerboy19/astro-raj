import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/server/db";

export async function GET(req: Request) {
  const admin = await currentAdmin();
  if (!admin?.perms.has("reports")) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const [r] = (await (async () => { const sql = db(); return sql ? sql`select pdf, pdf_name from report_orders where id = ${id} and pdf is not null` : []; })());
  if (!r) return NextResponse.json({ error: "No PDF yet" }, { status: 404 });
  return new NextResponse(new Uint8Array(r.pdf as Buffer), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${r.pdf_name}"`, "Cache-Control": "no-store" } });
}
