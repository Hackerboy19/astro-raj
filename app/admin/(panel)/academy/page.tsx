import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { q, fmtDate } from "@/lib/admin/queries";
import { courses } from "@/lib/content";
import { CertificateForm, LessonForm, ToggleAction } from "@/components/admin/AdminForms";
import { inr } from "@/lib/format";

export const metadata = { title: "Academy" };

export default async function Academy() {
  await requireAdmin("academy");
  const { rows, error } = await q(`select * from enrolments order by created_at desc limit 300`);
  const counts = await q<{ course_slug: string; n: number }>(`select course_slug, count(*)::int as n from enrolments group by 1`);
  const byCourse = new Map(counts.rows.map((r) => [r.course_slug, r.n]));
  const lessons = await q<{ id: number; course_slug: string; module_title: string; title: string; video_url: string | null; duration: string | null; sort: number; free_preview: boolean }>(`select * from course_lessons order by course_slug, sort, id`);
  const certs = await q<{ id: string; email: string; name: string; course_slug: string; issued_at: Date; revoked: boolean }>(`select * from certificates order by issued_at desc limit 200`);
  const progress = await q<{ email: string; course_slug: string; done: number }>(`select p.email, l.course_slug, count(*)::int done from lesson_progress p join course_lessons l on l.id = p.lesson_id group by 1, 2`);
  return (
    <>
      <AdminHeader title="Astro Raj Academy" sub="Course catalogue and paid enrolments (created automatically when a course order is paid)." />
      <DbNotice error={error} />
      <h2 className="mb-3 font-[family-name:var(--font-display)] text-2xl">Courses</h2>
      <Table head={["Course", "Level", "Duration", "Price", "Enrolments (this site)", ""]}>
        {courses.map((c) => (
          <tr key={c.slug}>
            <Td>{c.title}</Td><Td className="text-xs">{c.level}</Td><Td className="text-xs">{c.duration}</Td><Td>{inr(c.price)}</Td>
            <Td>{byCourse.get(c.slug) ?? 0}</Td><Td><Link href={`/courses/${c.slug}`} target="_blank" className="text-xs text-gold">View ↗</Link></Td>
          </tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Lessons (student dashboard content)</h2>
      <div className="space-y-3">
        {courses.map((c) => {
          const ls = lessons.rows.filter((l) => l.course_slug === c.slug);
          return (
            <details key={c.slug} className="card-cosmic p-5">
              <summary className="cursor-pointer text-sm"><strong>{c.title}</strong> · {ls.length} lesson{ls.length === 1 ? "" : "s"}</summary>
              <div className="mt-4 space-y-4">
                {ls.map((l) => (
                  <div key={l.id} className="rounded-xl border border-gold/10 p-3"><LessonForm courseSlug={c.slug} modules={c.curriculum.map((m) => m.title)} lesson={{ ...l, id: Number(l.id) }} /><div className="mt-1"><ToggleAction body={{ action: "lessonDelete", id: Number(l.id) }} label="Delete" confirmText="Delete this lesson?" /></div></div>
                ))}
                <div className="rounded-xl border border-dashed border-gold/25 p-3"><LessonForm courseSlug={c.slug} modules={c.curriculum.map((m) => m.title)} /></div>
              </div>
            </details>
          );
        })}
      </div>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Certificates</h2>
      {rows.length > 0 && <div className="card-cosmic mb-4 p-5"><CertificateForm courses={courses.map((c) => ({ slug: c.slug, title: c.title }))} students={rows.map((r) => ({ email: String(r.email), name: String(r.name), course_slug: String(r.course_slug) }))} /></div>}
      <Table head={["Certificate", "Student", "Course", "Issued", ""]} empty={!certs.rows.length}>
        {certs.rows.map((c) => (
          <tr key={c.id}><Td><a href={`/certificates/${c.id}`} target="_blank" className="font-mono text-xs text-gold">{c.id} ↗</a></Td><Td>{c.name}<br /><span className="text-xs text-lavender">{c.email}</span></Td>
            <Td className="text-xs">{courses.find((x) => x.slug === c.course_slug)?.title}</Td><Td className="text-xs">{fmtDate(c.issued_at)}</Td>
            <Td><ToggleAction body={{ action: "certificateRevoke", id: c.id, revoked: !c.revoked }} label={c.revoked ? "Restore" : "Revoke"} /></Td></tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Students</h2>
      <Table head={["Enrolled", "Student", "Course", "Order", "Progress", "Status"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <Td className="text-xs">{fmtDate(r.created_at)}</Td>
            <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email)} · {String(r.phone ?? "")}</span></Td>
            <Td>{courses.find((c) => c.slug === r.course_slug)?.title ?? String(r.course_slug)}</Td>
            <Td className="font-mono text-xs text-gold">{String(r.order_id)}</Td>
            <Td className="text-xs">{progress.rows.find((p) => p.email === r.email && p.course_slug === r.course_slug)?.done ?? 0} / {lessons.rows.filter((l) => l.course_slug === r.course_slug).length} lessons</Td>
            <Td><Badge v={String(r.status)} /></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
