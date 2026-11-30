import { NextResponse } from "next/server";
import { currentAdmin } from "@/lib/admin/auth";
import { attachExpertPdf } from "@/lib/server/reports";

/** Upload Guruji's written reading (PDF, ≤ 10 MB); the automated chart appendix is merged in automatically. */
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  if (!admin.perms.has("reports")) return NextResponse.json({ error: "No permission" }, { status: 403 });
  const form = await req.formData();
  const id = String(form.get("id") ?? "");
  const file = form.get("file");
  if (!id || !(file instanceof File)) return NextResponse.json({ error: "Choose a PDF file" }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "PDF must be under 10 MB" }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (String.fromCharCode(...bytes.slice(0, 5)) !== "%PDF-") return NextResponse.json({ error: "That file is not a PDF" }, { status: 400 });
  try { await attachExpertPdf(id, bytes); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  return NextResponse.json({ ok: true });
}
