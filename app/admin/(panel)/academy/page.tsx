import Link from "next/link";
import { AdminHeader, Badge, DbNotice, Table, Td } from "@/components/admin/ui";
import { q, fmtDate } from "@/lib/admin/queries";
import { courses } from "@/lib/content";
import { inr } from "@/lib/format";

export const metadata = { title: "Academy" };

export default async function Academy() {
  const { rows, error } = await q(`select * from enrolments order by created_at desc limit 300`);
  const counts = await q<{ course_slug: string; n: number }>(`select course_slug, count(*)::int as n from enrolments group by 1`);
  const byCourse = new Map(counts.rows.map((r) => [r.course_slug, r.n]));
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
      <h2 className="mb-3 mt-10 font-[family-name:var(--font-display)] text-2xl">Students</h2>
      <Table head={["Enrolled", "Student", "Course", "Order", "Status"]} empty={!rows.length}>
        {rows.map((r) => (
          <tr key={String(r.id)}>
            <Td className="text-xs">{fmtDate(r.created_at)}</Td>
            <Td>{String(r.name)}<br /><span className="text-xs text-lavender">{String(r.email)} · {String(r.phone ?? "")}</span></Td>
            <Td>{courses.find((c) => c.slug === r.course_slug)?.title ?? String(r.course_slug)}</Td>
            <Td className="font-mono text-xs text-gold">{String(r.order_id)}</Td>
            <Td><Badge v={String(r.status)} /></Td>
          </tr>
        ))}
      </Table>
    </>
  );
}
