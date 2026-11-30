import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { certificatePdf } from "@/lib/server/academy";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c] = (await (async () => { const sql = db(); return sql ? sql`select id, name, course_slug, issued_at, revoked from certificates where id = ${id}` : []; })());
  if (!c || c.revoked) return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
  const bytes = await certificatePdf(c as never);
  return new NextResponse(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${id}.pdf"`, "Cache-Control": "public, max-age=3600" } });
}
