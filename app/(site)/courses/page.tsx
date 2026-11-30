import type { Metadata } from "next";
import { Award, MonitorPlay, Users, Video } from "lucide-react";
import { PageHero, SectionHeading } from "@/components/ui/primitives";
import { CourseCard } from "@/components/cards/Cards";
import { courses, whatsappLink } from "@/lib/content";

export const metadata: Metadata = {
  title: "Astro Raj Academy — Vedic Astrology, Vastu, Numerology & Rudraksha Courses",
  description: "Certification courses by Astrologer Rajat Thakur: Advanced Vastu, Blank Chart Prediction, Astrology Mentorship, The Ultimate Astrology Course, Rudraksha and Numerology.",
  alternates: { canonical: "/courses" },
};

export default function CoursesPage() {
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Courses" }]} eyebrow="Astro Raj Vedic Academy"
        title={<>Master Vedic science with <em className="gold-text">live mentorship</em></>}
        lead="Practical, authentic certification courses designed to transform enthusiastic learners into confident professional astrologers, Vastu consultants and spiritual practitioners." image="/images/courses/ultimate-astrology.jpg">
        <ul className="mt-9 flex flex-wrap gap-2">
          {[[Video, "Live interactive batches"], [Award, "Certificate of completion"], [MonitorPlay, "Lifetime recording access"], [Users, "Direct guidance from Rajat Thakur"]].map(([I, t]) => {
            const Icon = I as typeof Video;
            return <li key={t as string} className="chip"><Icon className="h-3.5 w-3.5" />{t as string}</li>;
          })}
        </ul>
      </PageHero>
      <section className="bg-midnight py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow={`${courses.length} programmes`} title="Course catalogue" />
          <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{courses.map((c) => <CourseCard key={c.slug} course={c} />)}</div>
          <div data-reveal className="card-cosmic mt-16 flex flex-col items-center justify-between gap-6 p-8 text-center md:flex-row md:text-left">
            <div><p className="font-[family-name:var(--font-display)] text-3xl">Not sure which course fits you?</p><p className="mt-2 text-lavender">Talk to a course counselor about your level and goals.</p></div>
            <a href={whatsappLink("Hari Om! I am interested in joining Astro Raj Academy courses. Please help me choose the right course.")} target="_blank" rel="noopener noreferrer" className="btn-gold">Talk to Course Counselor</a>
          </div>
        </div>
      </section>
    </>
  );
}
