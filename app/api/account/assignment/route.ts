import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { isEnrolled } from "@/lib/server/academy-access";
import { rateLimit } from "@/lib/server/rate-limit";

const schema = z.object({ assignmentId: z.number().int(), body: z.string().trim().min(20).max(8000), link: z.string().trim().url().max(500).optional().or(z.literal("")) });

export async function POST(req: Request) {
  const limited = rateLimit(req, "assignment", 10, 30 * 60_000);
  if (limited) return limited;
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Please check your submission" }, { status: 422 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const [a] = await sql<{ id: number; course_slug: string }[]>`select id, course_slug from course_assignments where id = ${p.data.assignmentId}`;
  if (!a) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
  if (!(await isEnrolled(email, a.course_slug))) return NextResponse.json({ error: "Enrol in this course to submit work" }, { status: 403 });
  await sql`insert into assignment_submissions (assignment_id, email, body, link) values (${a.id}, ${email}, ${p.data.body}, ${p.data.link || null})`;
  return NextResponse.json({ ok: true });
}
