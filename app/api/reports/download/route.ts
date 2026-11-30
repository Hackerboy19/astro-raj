import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { currentCustomer } from "@/lib/server/customer-auth";

/** Secure report download: either the personal token from the delivery email, or ?id= for the signed-in owner. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const token = sp.get("token"), id = sp.get("id");
  const sql = db();
  if (!sql || (!token && !id)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let rows: { pdf: Buffer; pdf_name: string }[] = [];
  if (token) rows = await sql`select pdf, pdf_name from report_orders where download_token = ${token} and status = 'delivered' and pdf is not null`;
  else {
    const email = await currentCustomer();
    if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    rows = await sql`select pdf, pdf_name from report_orders where id = ${id} and email = ${email} and status = 'delivered' and pdf is not null`;
  }
  if (!rows[0]) return NextResponse.json({ error: "Report not found or not yet delivered" }, { status: 404 });
  return new NextResponse(new Uint8Array(rows[0].pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${rows[0].pdf_name}"`, "Cache-Control": "private, no-store" } });
}
