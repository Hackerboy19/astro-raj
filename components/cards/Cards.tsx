import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Clock, Star, Users } from "lucide-react";
import type { Course, Product, Service, Testimonial } from "@/lib/content";
import { isConsultationService } from "@/lib/content";
import { Price } from "@/components/ui/primitives";
import AddToCartButton from "@/components/shop/AddToCartButton";
import { discountPct } from "@/lib/format";
import { Money } from "@/lib/prices-client";

export function ServiceCard({ service, priority = false }: { service: Service; priority?: boolean }) {
  const consult = isConsultationService(service);
  return (
    <article data-reveal className="group card-cosmic flex h-full flex-col overflow-hidden transition-transform duration-500 hover:-translate-y-1.5">
      <Link href={`/services/${service.slug}`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden>
        <Image src={service.image} alt="" fill priority={priority} sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw" className="object-cover transition duration-[1.2s] ease-[var(--ease-cosmic)] group-hover:scale-[1.07]" />
        <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/20 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full border border-gold/40 bg-midnight/70 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold backdrop-blur">
          {service.onlineAvailable && service.offlineAvailable ? "Online & In-person" : service.onlineAvailable ? "Online" : "In-person"}
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-[family-name:var(--font-display)] text-2xl leading-snug">
          <Link href={`/services/${service.slug}`} className="transition hover:text-gold">{service.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-lavender">{service.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-lavender">Starting from</span>
            <Money k={`service:${service.slug}`} inr={service.priceStartingFrom} className="font-[family-name:var(--font-display)] text-2xl text-gold-bright" />
          </div>
          <Link href={consult ? `/book-consultation?service=${service.slug}&mode=online` : `/services/${service.slug}#book`} className="btn-ghost px-4 py-2 text-xs">
            {consult ? "Book Online" : "Book Now"} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ProductCard({ product }: { product: Product }) {
  const off = discountPct(product.price, product.originalPrice);
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-gold/12 bg-gradient-to-b from-cosmic/90 to-midnight transition duration-500 hover:-translate-y-1 hover:border-gold/40 hover:shadow-[var(--shadow-glow)] motion-reduce:hover:translate-y-0">
      <Link href={`/shop/${product.slug}`} className="relative m-2 block aspect-square overflow-hidden rounded-[calc(var(--radius-card)-0.4rem)] bg-midnight ring-1 ring-gold/10">
        <Image src={product.images[0]} alt={product.name} fill sizes="(min-width:1280px) 25vw, (min-width:768px) 33vw, 50vw" className="object-cover transition duration-700 ease-[var(--ease-cosmic)] group-hover:scale-[1.05] group-hover:opacity-0" />
        {product.images[1] && (
          <Image src={product.images[1]} alt="" aria-hidden fill sizes="(min-width:1280px) 25vw, (min-width:768px) 33vw, 50vw" className="scale-105 object-cover opacity-0 transition duration-700 group-hover:scale-100 group-hover:opacity-100" />
        )}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5 transition-transform duration-500 ease-[var(--ease-cosmic)] group-hover:translate-x-0.5">
          {product.certified && <span className="inline-flex items-center gap-1 rounded-full bg-midnight/80 px-2.5 py-1 text-[10px] font-semibold text-gold backdrop-blur"><BadgeCheck className="h-3 w-3" />Certified</span>}
          {off > 0 && <span className="rounded-full bg-gold px-2.5 py-1 text-[10px] font-bold text-midnight">{off}% OFF</span>}
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-midnight/60 via-transparent to-transparent opacity-0 transition duration-500 group-hover:opacity-100" />
        {!product.inStock && <span className="absolute inset-x-3 bottom-3 rounded-full bg-midnight/85 py-1.5 text-center text-xs text-lavender">Currently unavailable</span>}
      </Link>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-2 sm:px-5 sm:pb-5">
        <p className="text-[10px] uppercase tracking-[0.18em] text-gold">{product.categoryLabel}</p>
        <h3 className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug sm:text-[15px]">
          <Link href={`/shop/${product.slug}`} className="hover:text-gold">{product.name}</Link>
        </h3>
        <Link href={`/shop/${product.slug}`} tabIndex={-1} aria-hidden className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gold opacity-80 transition-opacity group-hover:opacity-100">View product <ArrowRight className="h-3.5 w-3.5" /></Link>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-4">
          <Price k={`product:${product.slug}`} price={product.price} original={product.originalPrice} size="sm" />
          <AddToCartButton compact disabled={!product.inStock} line={{ kind: "product", slug: product.slug, name: product.name, price: product.price, image: product.images[0] }} />
        </div>
      </div>
    </article>
  );
}

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="group card-cosmic flex h-full flex-col overflow-hidden transition-[transform,box-shadow,border-color] duration-[400ms] ease-[var(--ease-cosmic)] hover:-translate-y-1.5 hover:border-gold/35 hover:shadow-[var(--shadow-glow)] motion-reduce:hover:translate-y-0">
      <Link href={`/courses/${course.slug}`} className="relative block aspect-[16/10] overflow-hidden">
        <Image src={course.image} alt={course.title} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 ease-[var(--ease-cosmic)] group-hover:scale-[1.05]" />
        <span className="absolute left-4 top-4 chip bg-card/90 backdrop-blur">{course.level}</span>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center gap-1.5 text-xs text-lavender"><Clock className="h-3.5 w-3.5 text-gold" />{course.duration}</p>
        <p className="mt-1 text-xs text-lavender">{course.mode} · {course.language}</p>
        <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl leading-snug"><Link href={`/courses/${course.slug}`} className="hover:text-gold">{course.title}</Link></h3>
        <p className="mt-2 line-clamp-3 text-sm text-lavender">{course.shortDescription}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <div><Price k={`course:${course.slug}`} price={course.price} original={course.originalPrice} size="sm" /><span className="block text-[11px] text-lavender">Inclusive of certificate</span></div>
          <Link href={`/courses/${course.slug}`} className="btn-ghost px-4 py-2 text-xs">View Course <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>
    </article>
  );
}

export function TestimonialCard({ t }: { t: Testimonial }) {
  return (
    <figure className="card-ivory flex h-full flex-col p-7 sm:p-8">
      <svg aria-hidden width="34" height="26" viewBox="0 0 34 26" className="text-gold-deep"><path fill="currentColor" d="M0 26V15Q0 6 5 2.5 9 0 14 0v5q-4 0-6 3t-2 7h7v11Zm20 0V15q0-9 5-12.5Q29 0 34 0v5q-4 0-6 3t-2 7h7v11Z" opacity=".55" /></svg>
      <blockquote className="mt-4 flex-1 font-[family-name:var(--font-display)] text-xl leading-snug text-ink sm:text-[1.35rem]">{t.quote}</blockquote>
      <figcaption className="mt-6 border-t border-ink/10 pt-4">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">{t.name}</p>
        <p className="mt-0.5 text-xs text-lavender">{[t.location, t.service].filter(Boolean).join(" • ")}{t.date ? ` — ${t.date}` : ""}</p>
      </figcaption>
    </figure>
  );
}
