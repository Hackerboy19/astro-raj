import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, MapPin, MonitorPlay, Phone, Video } from "lucide-react";
import { Breadcrumbs, PageHero, SectionHeading } from "@/components/ui/primitives";
import { ServiceCard } from "@/components/cards/Cards";
import Faq from "@/components/ui/Faq";
import ServiceBookingForm from "@/components/booking/ServiceBookingForm";
import { CATEGORY_PAGES, categoryById, categoryBySlug, faqs, getService, isConsultationService, pricingMatrix, services, servicesInCategory, site, whatsappLink, type Service } from "@/lib/content";
import { absoluteUrl, inr } from "@/lib/format";

export const dynamicParams = false;
export function generateStaticParams() {
  return [...CATEGORY_PAGES.map((c) => ({ slug: c.slug })), ...services.map((s) => ({ slug: s.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = categoryBySlug(slug);
  if (cat) return { title: `${cat.label} | Astrologer Rajat Thakur`, description: cat.blurb, alternates: { canonical: `/services/${slug}` }, openGraph: { images: [cat.image] } };
  const s = getService(slug);
  if (!s) return {};
  return { title: `${s.title} | Astrologer Rajat Thakur`, description: s.shortDescription, alternates: { canonical: `/services/${slug}` }, openGraph: { images: [s.image] } };
}

/** Services booked through the consultation engine use the published audio/video pricing matrix. */
const usesEngine = (s: Service) => isConsultationService(s) && s.priceStartingFrom === pricingMatrix[0].price;

export default async function ServiceRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = categoryBySlug(slug);
  if (cat) return <CategoryPage slug={slug} />;
  const s = getService(slug);
  if (!s) notFound();
  return <ServiceDetail s={s} />;
}

function CategoryPage({ slug }: { slug: string }) {
  const cat = categoryBySlug(slug)!;
  const list = servicesInCategory(cat.id);
  const catFaqs = faqs.filter((f) => (cat.id === "puja" ? /Puja/i.test(f.question) : cat.id === "gemstones" ? /gemstone/i.test(f.question) : /consultation|Kundli|reschedule/i.test(f.question)));
  return (
    <>
      <PageHero crumbs={[{ label: "Home", href: "/" }, { label: "Services", href: "/services" }, { label: cat.label }]} eyebrow={cat.tagline} title={cat.label} lead={cat.blurb} image={cat.image}>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href={list.some(usesEngine) ? `/book-consultation?service=${list.find(usesEngine)!.slug}&mode=online` : `/services/${list[0].slug}#book`} className="btn-gold">Book Now <ArrowRight className="h-4 w-4" /></Link>
          <Link href={`/book-consultation?mode=offline&service=${list[0].slug}`} className="btn-ghost"><MapPin className="h-4 w-4" />Offline In-Person</Link>
        </div>
      </PageHero>
      <section className="bg-midnight py-20 sm:py-24">
        <div className="container-x">
          <SectionHeading eyebrow={`${list.length} offerings`} title={`Choose your ${cat.navLabel.toLowerCase()} service`} />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((s, i) => <ServiceCard key={s.slug} service={s} priority={i < 3} />)}</div>
        </div>
      </section>
      {catFaqs.length > 0 && (
        <section className="bg-cosmic-radial py-20"><div className="container-x max-w-4xl"><h2 className="display-md mb-8 text-center">Questions about {cat.navLabel}</h2><Faq items={catFaqs} /></div></section>
      )}
    </>
  );
}

function ServiceDetail({ s }: { s: Service }) {
  const cat = categoryById(s.categoryId)!;
  const engine = usesEngine(s);
  const related = servicesInCategory(s.categoryId).filter((x) => x.slug !== s.slug).slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Service", name: s.title, description: s.shortDescription, serviceType: cat.label,
    provider: { "@type": "Person", name: "Astrologer Rajat Thakur", url: absoluteUrl("/about") }, areaServed: "Worldwide", url: absoluteUrl(`/services/${s.slug}`),
    image: absoluteUrl(s.image), offers: { "@type": "Offer", priceCurrency: "INR", price: s.priceStartingFrom, availability: "https://schema.org/InStock" },
  };
  return (
    <>
      <section className="relative overflow-hidden bg-cosmic-radial pb-16 pt-32 sm:pt-40">
        <div className="container-x grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Services", href: "/services" }, { label: cat.label, href: `/services/${cat.slug}` }, { label: s.title }]} />
            <p className="eyebrow">{cat.tagline}</p>
            <h1 className="display-xl mt-4">{s.title}</h1>
            <p className="lead mt-6 max-w-xl">{s.shortDescription}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {s.onlineAvailable && <span className="chip"><MonitorPlay className="h-3.5 w-3.5" />Online</span>}
              {s.offlineAvailable && <span className="chip"><MapPin className="h-3.5 w-3.5" />In-person</span>}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <div><span className="block text-[11px] uppercase tracking-[0.18em] text-lavender">Starting from</span><span className="font-[family-name:var(--font-display)] text-4xl text-gold-bright">{inr(s.priceStartingFrom)}</span></div>
              {engine ? (
                <div className="flex flex-wrap gap-3">
                  <Link href={`/book-consultation?service=${s.slug}&mode=online`} className="btn-gold">Book Online <ArrowRight className="h-4 w-4" /></Link>
                  <Link href={`/book-consultation?service=${s.slug}&mode=offline`} className="btn-ghost">Offline</Link>
                </div>
              ) : <a href="#book" className="btn-gold">Request Booking <ArrowRight className="h-4 w-4" /></a>}
            </div>
          </div>
          <div className="frame-gold rise-in relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-gold/20" style={{ animationDelay: "0.2s" }}>
            <Image src={s.image} alt={s.title} fill priority sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-midnight py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-12">
            <div data-reveal><h2 className="display-md">About this {cat.id === "puja" ? "pooja" : "service"}</h2><p className="mt-4 text-[15px] leading-relaxed text-lavender">{s.fullDescription}</p></div>
            {!!s.benefits?.length && (
              <div data-reveal>
                <h2 className="display-md">Benefits</h2>
                <ul className="mt-5 grid gap-3 sm:grid-cols-2">{s.benefits.map((b) => <li key={b} className="flex gap-3 rounded-xl border border-gold/10 bg-cosmic/50 p-4 text-sm text-lavender"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{b}</li>)}</ul>
              </div>
            )}
            {!!s.inclusions?.length && (
              <div data-reveal>
                <h2 className="display-md">What&apos;s included</h2>
                <ul className="mt-5 space-y-2.5">{s.inclusions.map((b) => <li key={b} className="flex gap-3 text-sm text-lavender"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{b}</li>)}</ul>
              </div>
            )}
            {!!s.processSteps?.length && (
              <div data-reveal>
                <h2 className="display-md">How it works</h2>
                <ol className="mt-6 space-y-4">
                  {s.processSteps.map((p, i) => (
                    <li key={p.title} className="flex gap-5">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-gold/40 font-[family-name:var(--font-label)] text-sm text-gold">{i + 1}</span>
                      <div><p className="font-semibold">{p.title}</p><p className="mt-1 text-sm text-lavender">{p.description}</p></div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {engine && (
              <div data-reveal>
                <h2 className="display-md">Consultation pricing</h2>
                <div className="mt-5 overflow-x-auto rounded-2xl border border-gold/15">
                  <table className="w-full min-w-[480px] text-sm">
                    <thead className="bg-cosmic text-left text-[11px] uppercase tracking-[0.12em] text-lavender"><tr><th className="px-4 py-3">Format</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Normal (7–15 days)</th><th className="px-4 py-3">Urgent (24 hours)</th></tr></thead>
                    <tbody className="divide-y divide-gold/10">
                      {(["audio", "video"] as const).flatMap((t) => ([15, 30] as const).map((d) => {
                        const n = pricingMatrix.find((x) => x.id === `${t}-${d}-normal`)!, u = pricingMatrix.find((x) => x.id === `${t}-${d}-urgent`)!;
                        return (
                          <tr key={t + d}>
                            <td className="px-4 py-3"><span className="inline-flex items-center gap-2">{t === "audio" ? <Phone className="h-4 w-4 text-gold" /> : <Video className="h-4 w-4 text-gold" />}{t === "audio" ? "Audio" : "Video"}</span></td>
                            <td className="px-4 py-3">{d} min</td>
                            <td className="px-4 py-3"><Link className="text-gold-bright hover:underline" href={`/book-consultation?service=${s.slug}&mode=online&type=${t}&duration=${d}&urgency=normal`}>{inr(n.price)}</Link></td>
                            <td className="px-4 py-3"><Link className="text-ivory hover:underline" href={`/book-consultation?service=${s.slug}&mode=online&type=${t}&duration=${d}&urgency=urgent`}>{inr(u.price)}</Link></td>
                          </tr>
                        );
                      }))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {!!s.faqs?.length && <div><h2 className="display-md mb-6">Frequently asked</h2><Faq items={s.faqs} /></div>}
          </div>

          <aside id="book" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
            <div className="card-cosmic p-6 sm:p-7">
              <p className="eyebrow">{engine ? "Book this consultation" : "Book this service"}</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-2xl">{s.title}</p>
              <div className="gold-rule my-5" />
              {engine ? (
                <div className="space-y-3">
                  <p className="text-sm text-lavender">Choose audio or video, 15 or 30 minutes, and normal or urgent scheduling in the next step.</p>
                  <Link href={`/book-consultation?service=${s.slug}&mode=online`} className="btn-gold w-full">Book Online Consultation</Link>
                  <Link href={`/book-consultation?service=${s.slug}&mode=offline`} className="btn-ghost w-full">Request In-person Session</Link>
                </div>
              ) : (
                <ServiceBookingForm slug={s.slug} title={s.title} category={s.categoryId} price={inr(s.priceStartingFrom)} online={s.onlineAvailable !== false} offline={s.offlineAvailable !== false} whatsapp={whatsappLink()} />
              )}
              <p className="mt-5 text-center text-xs text-lavender">Questions? <a className="text-gold hover:underline" href={whatsappLink(`Hari Om Guruji! I have a question about ${s.title}.`)} target="_blank" rel="noopener noreferrer">WhatsApp {site.phone}</a></p>
            </div>
          </aside>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-cosmic-radial py-20">
          <div className="container-x"><SectionHeading eyebrow={cat.label} title="You may also seek" /><div className="mt-12 grid gap-5 md:grid-cols-3">{related.map((r) => <ServiceCard key={r.slug} service={r} />)}</div></div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
