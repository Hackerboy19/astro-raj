import { NextResponse } from "next/server";
import { birthSchema, fieldErrors } from "@/lib/validation";
import { buildKundliPdf } from "@/lib/server/reports";
import { rateLimit } from "@/lib/server/rate-limit";

/** Free automated Kundli PDF — generated on request and streamed back; birth details are not stored. */
export async function POST(req: Request) {
  const limited = rateLimit(req, "free-report", 10, 10 * 60_000);
  if (limited) return limited;
  const parsed = birthSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the birth details", fields: fieldErrors(parsed.error) }, { status: 422 });
  try {
    const bytes = await buildKundliPdf([parsed.data], "Free Janma Kundli");
    return new NextResponse(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="astro-raj-kundli-${parsed.data.date}.pdf"`, "Cache-Control": "no-store" } });
  } catch (e) {
    console.error("free report failed", (e as Error).message);
    return NextResponse.json({ error: "Could not generate the report. Please check the details and try again." }, { status: 500 });
  }
}
