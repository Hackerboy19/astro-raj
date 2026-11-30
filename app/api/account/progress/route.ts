import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";

export async function POST(req: Request) {
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = z.object({ lessonId: z.number().int(), done: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const sql = db()!;
  const [ok] = await sql`select 1 from course_lessons l join enrolments e on e.course_slug = l.course_slug and e.email = ${email} and e.status = 'active' where l.id = ${p.data.lessonId}`;
  if (!ok) return NextResponse.json({ error: "Not enrolled" }, { status: 403 });
  if (p.data.done) await sql`insert into lesson_progress (email, lesson_id) values (${email}, ${p.data.lessonId}) on conflict do nothing`;
  else await sql`delete from lesson_progress where email = ${email} and lesson_id = ${p.data.lessonId}`;
  return NextResponse.json({ ok: true });
}
