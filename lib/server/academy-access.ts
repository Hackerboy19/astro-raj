import "server-only";
import { db } from "./db";

/** Paid course content is only for active enrolments (created when a course order is paid). */
export async function isEnrolled(email: string, courseSlug: string) {
  const sql = db();
  if (!sql) return false;
  const [r] = await sql`select 1 from enrolments where lower(email) = ${email.toLowerCase()} and course_slug = ${courseSlug} and status = 'active' limit 1`;
  return Boolean(r);
}

/** Completion facts an admin uses before awarding a certificate (certificates are never issued automatically). */
export async function completion(email: string, courseSlug: string) {
  const sql = db()!;
  const [[l], [q], [a]] = await Promise.all([
    sql<{ total: number; done: number }[]>`select (select count(*)::int from course_lessons where course_slug = ${courseSlug}) total,
      (select count(*)::int from lesson_progress p join course_lessons x on x.id = p.lesson_id where p.email = ${email} and x.course_slug = ${courseSlug}) done`,
    sql<{ total: number; passed: number }[]>`select (select count(*)::int from course_quizzes where course_slug = ${courseSlug}) total,
      (select count(distinct a.quiz_id)::int from quiz_attempts a join course_quizzes z on z.id = a.quiz_id where a.email = ${email} and z.course_slug = ${courseSlug} and a.passed) passed`,
    sql<{ total: number; approved: number }[]>`select (select count(*)::int from course_assignments where course_slug = ${courseSlug}) total,
      (select count(distinct s.assignment_id)::int from assignment_submissions s join course_assignments x on x.id = s.assignment_id where s.email = ${email} and x.course_slug = ${courseSlug} and s.status = 'approved') approved`,
  ]);
  const complete = l.total > 0 && l.done >= l.total && q.passed >= q.total && a.approved >= a.total;
  return { lessons: l, quizzes: q, assignments: a, complete };
}
