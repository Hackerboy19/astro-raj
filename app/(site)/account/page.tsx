import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, CalendarCheck, Crown, Download, FileText, Gift } from "lucide-react";
import { AccountLogin, ReferralBox, SignOut } from "@/components/revenue/AccountClient";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { getContent } from "@/lib/server/content-store";
import { getCourse, getService } from "@/lib/content";
import { formatMoney } from "@/lib/currency";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Account", robots: { index: false, follow: false } };

const Card = ({ icon: I, title, children }: { icon: typeof BookOpen; title: string; children: React.ReactNode }) => (
  <section className="card-cosmic p-6"><h2 className="mb-4 flex items-center gap-2 font-[family-name:var(--font-display)] text-2xl"><I className="h-5 w-5 text-gold" />{title}</h2>{children}</section>
);
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-lavender">{children}</p>;

export default async function Account({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const email = await currentCustomer();
  if (!email) return (
    <section className="grid min-h-[80vh] place-items-center bg-cosmic-radial px-5 pt-28">
      <div className="card-cosmic w-full max-w-md p-8">
        <p className="eyebrow">My Astro Raj</p>
        <h1 className="display-md mt-3">Sign in to your account</h1>
        <p className="mb-6 mt-2 text-sm text-lavender">Access your courses, reports, membership and certificates. No password needed.</p>
        <AccountLogin expired={(await searchParams).expired === "1"} />
      </div>
    </section>
  );
  const sql = db()!;
  const [courses, lessons, progress, reports, members, certs, bookings, myCode, prog] = await Promise.all([
    sql<{ course_slug: string }[]>`select distinct course_slug from enrolments where email = ${email} and status = 'active'`,
    sql<{ course_slug: string; n: number }[]>`select course_slug, count(*)::int n from course_lessons group by 1`,
    sql<{ course_slug: string; n: number }[]>`select l.course_slug, count(*)::int n from lesson_progress p join course_lessons l on l.id = p.lesson_id where p.email = ${email} group by 1`,
    sql<{ id: string; report_code: string; status: string; delivered_at: Date | null; created_at: Date }[]>`select id, report_code, status, delivered_at, created_at from report_orders where email = ${email} and payment_status = 'paid' order by created_at desc`,
    sql<{ id: string; plan_code: string; status: string; expires_at: Date | null; name: string }[]>`select m.id, m.plan_code, m.status, m.expires_at, p.name from memberships m join membership_plans p on p.code = m.plan_code where m.email = ${email} and m.payment_status = 'paid' order by m.created_at desc`,
    sql<{ id: string; course_slug: string; issued_at: Date }[]>`select id, course_slug, issued_at from certificates where email = ${email} and not revoked`,
    sql<{ id: string; service_slug: string; slot_date: string; slot_time: string; status: string; amount: string; currency: string }[]>`select id, service_slug, slot_date, slot_time, status, amount, currency from consultation_bookings where email = ${email} order by slot_date desc nulls last limit 10`,
    sql<{ code: string }[]>`select code from coupons where referrer_email = ${email} and active limit 1`,
    getContent("referralProgram"),
  ]);
  const count = (rows: { course_slug: string; n: number }[], s: string) => rows.find((r) => r.course_slug === s)?.n ?? 0;
  return (
    <section className="bg-cosmic-radial pb-24 pt-32">
      <div className="container-x">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">My Astro Raj</p><h1 className="display-lg mt-2">Hari Om 🙏</h1><p className="mt-1 text-sm text-lavender">{email}</p></div><SignOut /></div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card icon={BookOpen} title="My courses">
            {courses.length === 0 ? <Empty>No courses yet. <Link href="/courses" className="text-gold underline">Explore the Academy</Link></Empty> : (
              <ul className="space-y-3">{courses.map((c) => { const total = count(lessons, c.course_slug), done = count(progress, c.course_slug); return (
                <li key={c.course_slug}><Link href={`/account/courses/${c.course_slug}`} className="block rounded-xl border border-gold/15 p-4 hover:border-gold/40">
                  <span className="font-semibold">{getCourse(c.course_slug)?.title}</span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-gold/10"><span className="block h-full bg-gold" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                  <span className="mt-1 block text-xs text-lavender">{total ? `${done} of ${total} lessons complete` : "Lessons are being published by the Academy team"}</span></Link></li>); })}</ul>
            )}
          </Card>
          <Card icon={FileText} title="My reports">
            {reports.length === 0 ? <Empty>No reports yet. <Link href="/reports" className="text-gold underline">Get your free Kundli</Link></Empty> : (
              <ul className="divide-y divide-gold/10">{reports.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm"><span>{r.report_code.replace(/-/g, " ")}<br /><span className="text-xs text-lavender">{r.id} · {r.status.replace(/_/g, " ")}</span></span>
                  {r.status === "delivered" ? <a href={`/api/reports/download?id=${r.id}`} className="btn-ghost px-3 py-1.5 text-xs"><Download className="h-3.5 w-3.5" />PDF</a> : <span className="text-xs text-gold">Being prepared by Rajat Thakur</span>}</li>))}</ul>
            )}
          </Card>
          <Card icon={CalendarCheck} title="My consultations">
            {bookings.length === 0 ? <Empty>No consultations yet. <Link href="/book-consultation" className="text-gold underline">Book a consultation</Link></Empty> : (
              <ul className="divide-y divide-gold/10">{bookings.map((b) => <li key={b.id} className="py-3 text-sm">{getService(b.service_slug)?.title}<br /><span className="text-xs text-lavender">{b.id} · {String(b.slot_date ?? "").slice(0, 10)} {b.slot_time} IST · {b.status.replace(/_/g, " ")} · {formatMoney(Number(b.amount), b.currency)}</span></li>)}</ul>
            )}
          </Card>
          <Card icon={Crown} title="Membership">
            {members.length === 0 ? <Empty>You are not a member yet.</Empty> : members.map((m) => <p key={m.id} className="text-sm">{m.name} · <span className={m.status === "active" ? "text-success" : "text-lavender"}>{m.status}</span>{m.expires_at ? ` · valid until ${new Date(m.expires_at).toLocaleDateString("en-IN")}` : ""}</p>)}
          </Card>
          <Card icon={Award} title="Certificates">
            {certs.length === 0 ? <Empty>Certificates appear here when you complete a course.</Empty> : certs.map((c) => <p key={c.id} className="text-sm">{getCourse(c.course_slug)?.title} · <a href={`/api/certificates/${c.id}`} className="text-gold underline">Download</a> · <Link href={`/certificates/${c.id}`} className="text-xs text-lavender">verify</Link></p>)}
          </Card>
          {prog.enabled && <Card icon={Gift} title="Refer a friend"><ReferralBox initial={myCode[0]?.code ?? null} percent={prog.percent} /></Card>}
        </div>
      </div>
    </section>
  );
}
