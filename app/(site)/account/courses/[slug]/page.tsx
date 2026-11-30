import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Circle, Lock, PlayCircle } from "lucide-react";
import { LessonComplete } from "@/components/revenue/AccountClient";
import { currentCustomer } from "@/lib/server/customer-auth";
import { db } from "@/lib/server/db";
import { getCourse } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Course", robots: { index: false, follow: false } };

/** Converts common share links to embeddable players. */
const embed = (u: string) => {
  const yt = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1`;
  const vm = u.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return u;
};

export default async function CoursePlayer({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ l?: string }> }) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();
  const email = await currentCustomer();
  if (!email) redirect("/account");
  const sql = db()!;
  const [enrolled] = await sql`select 1 from enrolments where email = ${email} and course_slug = ${slug} and status = 'active' limit 1`;
  const lessons = await sql<{ id: number; module_title: string; title: string; video_url: string | null; duration: string | null; free_preview: boolean }[]>`select * from course_lessons where course_slug = ${slug} order by sort, id`;
  const done = new Set((await sql<{ lesson_id: number }[]>`select lesson_id from lesson_progress where email = ${email}`).map((r) => Number(r.lesson_id)));
  const canSee = (l: (typeof lessons)[number]) => !!enrolled || l.free_preview;
  const wanted = (await searchParams).l;
  const current = lessons.find((l) => String(l.id) === wanted && canSee(l)) ?? lessons.find(canSee);
  const modules = [...new Set(lessons.map((l) => l.module_title))];
  return (
    <section className="bg-midnight pb-20 pt-28">
      <div className="container-x">
        <Link href="/account" className="text-xs text-gold">← My account</Link>
        <h1 className="display-md mt-3">{course.title}</h1>
        {!enrolled && <p className="mt-2 text-sm text-lavender">You can watch preview lessons. <Link href={`/courses/${slug}`} className="text-gold underline">Enroll</Link> to unlock the full course.</p>}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            {current?.video_url ? (
              <div className="aspect-video overflow-hidden rounded-[var(--radius-card)] border border-gold/20 bg-black">
                <iframe src={embed(current.video_url)} title={current.title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen className="h-full w-full" referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            ) : <div className="card-cosmic grid aspect-video place-items-center p-8 text-center text-sm text-lavender">{lessons.length ? "This lesson has no video yet." : "Lessons for this course are being published by the Academy team. You'll find them here shortly."}</div>}
            {current && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div><p className="text-xs uppercase tracking-[0.16em] text-gold">{current.module_title}</p><h2 className="font-[family-name:var(--font-display)] text-2xl">{current.title}</h2></div>
                {enrolled && <LessonComplete lessonId={Number(current.id)} done={done.has(Number(current.id))} />}
              </div>
            )}
          </div>
          <aside className="card-cosmic max-h-[70vh] overflow-y-auto p-4">
            <p className="mb-3 text-xs text-lavender">{[...done].filter((id) => lessons.some((l) => Number(l.id) === id)).length} / {lessons.length} complete</p>
            {modules.map((m) => (
              <div key={m} className="mb-4"><p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-gold">{m}</p>
                <ul className="space-y-1">{lessons.filter((l) => l.module_title === m).map((l) => (
                  <li key={l.id}>{canSee(l) ? (
                    <Link href={`?l=${l.id}`} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${current?.id === l.id ? "bg-gold/15 text-ivory" : "text-lavender hover:text-ivory"}`}>
                      {done.has(Number(l.id)) ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : current?.id === l.id ? <PlayCircle className="h-4 w-4 shrink-0 text-gold" /> : <Circle className="h-4 w-4 shrink-0 text-gold/40" />}{l.title}<span className="ml-auto text-[10px]">{l.duration}</span></Link>
                  ) : <span className="flex items-center gap-2 px-2 py-2 text-sm text-lavender/60"><Lock className="h-4 w-4" />{l.title}</span>}</li>
                ))}</ul>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </section>
  );
}
