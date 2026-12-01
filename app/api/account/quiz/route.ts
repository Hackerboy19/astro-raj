import { NextResponse } from "next/server";
import { z } from "zod";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { isEnrolled } from "@/lib/server/academy-access";
import { rateLimit } from "@/lib/server/rate-limit";

const schema = z.object({ quizId: z.number().int(), answers: z.array(z.number().int().min(0).max(9)).max(100) });

/** Grades a quiz attempt on the server (answers never reach the browser before submission). */
export async function POST(req: Request) {
  const limited = rateLimit(req, "quiz", 20, 10 * 60_000);
  if (limited) return limited;
  const email = await currentCustomer();
  if (!email) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid answers" }, { status: 422 });
  const sql = db();
  if (!sql) return NextResponse.json({ error: "Unavailable" }, { status: 503 });
  const [quiz] = await sql<{ id: number; course_slug: string; questions: { q: string; options: string[]; answer: number }[]; pass_percent: number }[]>`select * from course_quizzes where id = ${p.data.quizId}`;
  if (!quiz) return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  if (!(await isEnrolled(email, quiz.course_slug))) return NextResponse.json({ error: "Enrol in this course to take the quiz" }, { status: 403 });
  if (p.data.answers.length !== quiz.questions.length) return NextResponse.json({ error: "Please answer every question" }, { status: 422 });
  const correct = quiz.questions.map((q, i) => q.answer === p.data.answers[i]);
  const score = Math.round((correct.filter(Boolean).length / quiz.questions.length) * 100);
  const passed = score >= quiz.pass_percent;
  await sql`insert into quiz_attempts (quiz_id, email, score, passed, answers) values (${quiz.id}, ${email}, ${score}, ${passed}, ${sql.json(p.data.answers)})`;
  return NextResponse.json({ ok: true, score, passed, passPercent: quiz.pass_percent, correct });
}
