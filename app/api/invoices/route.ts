import { NextResponse } from "next/server";
import { invoicePdf } from "@/lib/server/invoices";
import { currentCustomer } from "@/lib/server/customer-auth";
import { currentAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/server/db";
import { TABLE, type Entity } from "@/lib/server/payments";

/** Invoice / receipt PDF — for the customer who paid (signed in) or an admin with payments access. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const entity = u.searchParams.get("entity") as Entity | null, id = u.searchParams.get("id") ?? "";
  if (!entity || !(entity in TABLE) || !id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const admin = await currentAdmin();
  if (!admin?.perms.has("payments")) {
    const email = await currentCustomer();
    if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
    const [own] = await sql.unsafe(`select 1 from ${TABLE[entity]} where id = $1 and lower(email) = $2 and payment_status = 'paid'`, [id, email]);
    if (!own) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const pdf = await invoicePdf(entity, id);
  if (!pdf) return NextResponse.json({ error: "No invoice for this item" }, { status: 404 });
  return new NextResponse(Buffer.from(pdf.bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${pdf.number.replace(/\//g, "-")}.pdf"`, "Cache-Control": "private, no-store" } });
}
