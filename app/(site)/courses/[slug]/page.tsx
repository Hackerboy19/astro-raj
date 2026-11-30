import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Award, CalendarClock, Check, Clock, Globe, Languages, MonitorPlay, Star, Users } from "lucide-react";
import { Breadcrumbs, Price } from "@/components/ui/primitives";
import AddToCartButton from "@/components/shop/AddToCartButton";
import Faq from "@/components/ui/Faq";
import { CourseCard } from "@/components/cards/Cards";
import { courses, getCourse, whatsappLink } from "@/lib/content";
import { absoluteUrl } from "@/lib/format";

export const dynamicParams = false;
export const generateStaticParams = () => courses.map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = getCourse((await params).slug);
  if (!c) return {};
  return { title: `${c.title} | Astro Raj Academy`, description: c.shortDescription, alternates: { canonical: `/courses/${c.slug}` }, openGraph: { images: [c.image] } };
}

export default async function CoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = getCourse((await params).slug);
  if (!c) notFound();
  const lessons = c.curriculum.reduce((a, m) => a + m.lessons.length, 0);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Course", name: c.title, description: c.shortDescription, inLanguage: c.language,
    provider: { "@type": "Organization", name: "Astro Raj", sameAs: absoluteUrl("/") },
    offers: { "@type": "Offer", price: c.price, priceCurrency: "INR", category: "Paid", url: absoluteUrl(`/courses/${c.slug}`) },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: c.mode, courseWorkload: c.duration },
    aggregateRating: { "@type": "AggregateRating", ratingValue: c.rating, reviewCount: c.reviewsCount },
  };
  const buy = <AddToCartButton line={{ kind: "course", slug: c.slug, name: c.title, price: c.price, image: c.image }} label="Enroll Now" className="w-full py-3.5" />;
  return (
    <>
      <section className="relative overflow-hidden bg-cosmic-radial pb-16 pt-28 sm:pt-36">
        <div className="container-x">
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Courses", href: "/courses" }, { label: c.title }]} />
          <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr]">
            <div>
              <div className="flex flex-wrap gap-2"><span className="chip">{c.level}</span><span className="chip">{c.categoryLabel}</span></div>
              <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl leading-tight sm:text-5xl lg:text-6xl">{c.title}</h1>
              <p className="lead mt-5">{c.shortDescription}</p>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm text-lavender">
                <li className="flex items-center gap-1.5"><Star className="h-4 w-4 fill-gold text-gold" />{c.rating} ({c.reviewsCount} reviews)</li>
                <li className="flex items-center gap-1.5"><Users className="h-4 w-4 text-gold" />{c.studentsEnrolled.toLocaleString("en-IN")}+ students</li>
                <li className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-gold" />{c.duration}</li>
                <li className="flex items-center gap-1.5"><Languages className="h-4 w-4 text-gold" />{c.language}</li>
              </ul>
            </div>
            <aside className="card-cosmic overflow-hidden lg:row-span-2 lg:sticky lg:top-28 lg:self-start">
              <div className="relative aspect-[16/10]"><Image src={c.image} alt={c.title} fill priority sizes="(min-width:1024px) 420px, 100vw" className="object-cover" /></div>
              <div className="space-y-4 p-6">
                <Price k={`course:${c.slug}`} price={c.price} original={c.originalPrice} size="lg" />
                <p className="text-xs text-lavender">Inclusive of certificate</p>
                {buy}
                <a href={whatsappLink(`Hari Om! I have a question about the ${c.title}.`)} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full">Ask a question</a>
                <ul className="space-y-2.5 border-t border-gold/10 pt-4 text-sm text-lavender">
                  <li className="flex gap-2"><MonitorPlay className="h-4 w-4 text-gold" />{c.mode}</li>
                  {c.batchStartDate && <li className="flex gap-2"><CalendarClock className="h-4 w-4 text-gold" />{c.batchStartDate}</li>}
                  <li className="flex gap-2"><Award className="h-4 w-4 text-gold" />{c.certificateProvided ? "Certificate of completion" : "No certificate"}</li>
                  <li className="flex gap-2"><Globe className="h-4 w-4 text-gold" />{c.curriculum.length} modules · {lessons} lessons</li>
                </ul>
              </div>
            </aside>
            <div className="space-y-12 pt-4">
              <div data-reveal><h2 className="display-md">About the course</h2><p className="mt-4 whitespace-pre-line leading-relaxed text-lavender">{c.fullDescription}</p></div>
              <div data-reveal>
                <h2 className="display-md">What you will learn</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">{c.learningOutcomes.map((o) => <li key={o} className="flex gap-3 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{o}</li>)}</ul>
              </div>
              <div>
                <h2 className="display-md" data-reveal>Syllabus</h2>
                <div className="mt-5 space-y-3">
                  {c.curriculum.map((m, i) => (
                    <details key={m.id} data-reveal open={i === 0} className="group rounded-2xl border border-gold/15 bg-cosmic/50 open:border-gold/35">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                        <span><span className="block text-[11px] uppercase tracking-[0.16em] text-gold">{m.duration}</span><span className="font-[family-name:var(--font-display)] text-xl">{m.title}</span></span>
                        <span className="text-xs text-lavender">{m.lessons.length} lessons</span>
                      </summary>
                      <ol className="space-y-2 px-5 pb-5">{m.lessons.map((l, j) => <li key={j} className="flex gap-3 text-sm text-lavender"><span className="text-gold/70 tabular-nums">{String(j + 1).padStart(2, "0")}</span>{l}</li>)}</ol>
                    </details>
                  ))}
                </div>
              </div>
              <div className="grid gap-6 sm:grid-cols-2">
                <div data-reveal className="card-cosmic p-6"><h2 className="font-[family-name:var(--font-display)] text-2xl">Course features</h2><ul className="mt-4 space-y-2.5">{c.features.map((f) => <li key={f} className="flex gap-2 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}</ul></div>
                <div data-reveal className="card-cosmic p-6"><h2 className="font-[family-name:var(--font-display)] text-2xl">Who it&apos;s for</h2><ul className="mt-4 space-y-2.5">{c.targetAudience.map((f) => <li key={f} className="flex gap-2 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{f}</li>)}</ul></div>
              </div>
              {!!c.faqs?.length && <div><h2 className="display-md mb-6">Course FAQs</h2><Faq items={c.faqs} /></div>}
            </div>
          </div>
        </div>
      </section>
      <section className="bg-midnight py-20"><div className="container-x"><h2 className="display-md mb-10">Other programmes</h2><div className="grid gap-5 md:grid-cols-3">{courses.filter((x) => x.slug !== c.slug).slice(0, 3).map((x) => <CourseCard key={x.slug} course={x} />)}</div></div></section>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/20 bg-midnight/95 p-3 backdrop-blur lg:hidden" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-3 pr-16"><Price k={`course:${c.slug}`} price={c.price} original={c.originalPrice} size="sm" /><div className="flex-1">{buy}</div></div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
