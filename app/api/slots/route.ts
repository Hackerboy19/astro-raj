import { NextResponse } from "next/server";
import { db } from "@/lib/server/db";
import { allowedDates, openSlots } from "@/lib/scheduling";

/** Returns bookable IST slots for a date. Taken = paid bookings + bookings awaiting payment for < 20 min. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const date = sp.get("date") ?? "";
  const urgency = (["normal", "urgent", "offline"].includes(sp.get("urgency") ?? "") ? sp.get("urgency") : "normal") as "normal" | "urgent" | "offline";
  if (!allowedDates(urgency).includes(date)) return NextResponse.json({ slots: [] });
  let taken: string[] = [];
  const sql = db();
  if (sql) {
    try {
      const rows = await sql<{ slot_time: string }[]>`
        select slot_time from consultation_bookings
        where slot_date = ${date} and status not in ('cancelled','refunded')
          and (payment_status = 'paid' or created_at > now() - interval '20 minutes')`;
      taken = rows.map((r) => r.slot_time);
    } catch { /* fall back to rule-based availability */ }
  }
  return NextResponse.json({ slots: openSlots(date, urgency, taken) }, { headers: { "Cache-Control": "no-store" } });
}
