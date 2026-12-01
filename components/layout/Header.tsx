"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Phone, ShoppingBag, X, MessageCircle, ArrowRight } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { CurrencySwitcher } from "@/lib/prices-client";
import AnnouncementBar from "./AnnouncementBar";

type NavItem = { label: string; href: string; submenu?: { label: string; href: string; description: string }[] };
type MegaService = { href: string; label: string; tagline: string; image: string };

export default function Header({
  nav, mega, phone, cleanPhone, whatsapp, topline, announcement,
}: { nav: NavItem[]; mega: MegaService[]; phone: string; cleanPhone: string; whatsapp: string; topline: string[]; announcement?: { text: string; href?: string } }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileServices, setMobileServices] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const { count, setOpen } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // Close menus when the route changes (state adjusted during render — no extra effect pass)
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) { setLastPath(pathname); setMobileOpen(false); setMegaOpen(false); }
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (setMobileOpen(false), setMegaOpen(false));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const openMega = () => { window.clearTimeout(closeTimer.current); setMegaOpen(true); };
  const closeMega = () => { closeTimer.current = window.setTimeout(() => setMegaOpen(false), 140); };

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      {announcement?.text ? <AnnouncementBar text={announcement.text} href={announcement.href} /> : null}
      {/* Top bar */}
      <div className={`hidden overflow-hidden border-b border-line bg-sand transition-[max-height,opacity] duration-500 md:block ${scrolled ? "max-h-0 opacity-0" : "max-h-10 opacity-100"}`}>
        <div className="container-x flex h-9 items-center justify-between text-[11px] tracking-wide text-lavender">
          <p className="truncate">{topline.join("  •  ")}</p>
          <div className="flex shrink-0 items-center gap-4">
            <a href={`tel:${cleanPhone}`} className="inline-flex items-center gap-1.5 hover:text-gold"><Phone className="h-3 w-3" />{phone}</a>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-gold-bright hover:text-gold"><MessageCircle className="h-3 w-3" />WhatsApp Rajat Thakur</a>
          </div>
        </div>
      </div>

      <nav
        aria-label="Primary"
        className={`transition-[background,box-shadow,backdrop-filter] duration-500 ${scrolled || megaOpen ? "bg-cream/95 shadow-[0_10px_30px_-24px_rgba(56,41,31,0.6)] backdrop-blur-xl" : "bg-cream/80 backdrop-blur"}`}
      >
        <div className="container-x flex h-[72px] items-center justify-between gap-6">
          <Link href="/" aria-label="Astro Raj — Home" className="relative shrink-0">
            <Image src="/images/logo/logo-saffron.png" alt="Astro Raj – Astrologer Rajat Thakur" width={1056} height={260} priority className="h-10 w-auto sm:h-11" />
          </Link>

          <ul className="hidden items-center gap-0.5 xl:flex">
            {nav.map((item) =>
              item.submenu ? (
                <li key={item.href} onMouseEnter={openMega} onMouseLeave={closeMega} className="relative">
                  <button
                    type="button"
                    aria-expanded={megaOpen}
                    aria-controls="mega-services"
                    onClick={() => setMegaOpen((v) => !v)}
                    className={`group inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[13.5px] font-medium tracking-wide transition-colors ${isActive(item.href) ? "text-gold" : "text-ivory hover:text-gold"}`}
                  >
                    {item.label}
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${megaOpen ? "rotate-180" : ""}`} />
                  </button>
                </li>
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`group/nav relative whitespace-nowrap rounded-full px-2.5 py-2 text-[13.5px] font-medium tracking-wide transition-colors duration-200 ${isActive(item.href) ? "text-gold" : "text-ivory hover:text-gold"}`}
                  >
                    {item.label}
                    {!isActive(item.href) && <span aria-hidden className="absolute inset-x-2.5 bottom-1 h-px origin-left scale-x-0 bg-gold/60 transition-transform duration-300 group-hover/nav:scale-x-100" />}
                    {isActive(item.href) && <motion.span layoutId="nav-dot" className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold" />}
                  </Link>
                </li>
              ),
            )}
          </ul>

          <div className="flex items-center gap-2">
            <CurrencySwitcher className="hidden md:inline-flex xl:hidden 2xl:inline-flex" />
            <button type="button" onClick={() => setOpen(true)} aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
              className="relative grid h-10 w-10 place-items-center rounded-full border border-gold/25 text-gold transition hover:border-gold hover:bg-gold/10">
              <ShoppingBag className="h-[18px] w-[18px]" />
              {count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-midnight">{count}</span>}
            </button>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp Rajat Thakur" className="hidden h-10 w-10 place-items-center rounded-full border border-line text-[#1f8f55] transition hover:border-[#1f8f55] sm:grid xl:hidden 2xl:grid"><MessageCircle className="h-[18px] w-[18px]" /></a>
            <Link href="/book-consultation" className="btn-gold hidden whitespace-nowrap px-5 py-2.5 text-[13px] sm:inline-flex">Book Consultation<span className="hidden 2xl:inline">&nbsp;with Rajat Thakur</span></Link>
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" aria-expanded={mobileOpen}
              className="group grid h-10 w-10 place-items-center rounded-full border border-line text-gold transition hover:border-gold/50 xl:hidden">
              <span aria-hidden className="flex w-5 flex-col items-end gap-[5px]">
                <span className="h-[1.5px] w-5 rounded bg-current transition-all duration-300 group-hover:w-3" />
                <span className="h-[1.5px] w-3.5 rounded bg-current transition-all duration-300 group-hover:w-5" />
                <span className="h-[1.5px] w-5 rounded bg-current transition-all duration-300 group-hover:w-4" />
              </span>
            </button>
          </div>
        </div>

        {/* Mega menu */}
        <AnimatePresence>
          {megaOpen && (
            <motion.div
              id="mega-services"
              onMouseEnter={openMega}
              onMouseLeave={closeMega}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-full hidden border-t border-line bg-cream shadow-[0_30px_60px_-40px_rgba(56,41,31,0.5)] xl:block"
            >
              <div className="container-x grid grid-cols-[1fr_1fr_1fr_300px] gap-5 py-8">
                <div className="col-span-3 grid grid-cols-3 gap-3">
                  {mega.map((m) => (
                    <Link key={m.href} href={m.href} className="group flex gap-4 rounded-2xl border border-transparent p-3 transition hover:border-line hover:bg-card">
                      <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                        <Image src={m.image} alt="" fill sizes="64px" className="object-cover transition duration-700 group-hover:scale-110" />
                      </span>
                      <span>
                        <span className="block font-[family-name:var(--font-display)] text-lg text-ivory group-hover:text-gold">{m.label}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-lavender">{m.tagline}</span>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="card-cosmic flex flex-col justify-between overflow-hidden p-5">
                  <div>
                    <p className="eyebrow">Personal guidance</p>
                    <p className="mt-2 font-[family-name:var(--font-display)] text-2xl leading-snug">Speak one-to-one with Astrologer Rajat Thakur</p>
                    <p className="mt-2 text-xs text-lavender">Audio or HD video • 15 or 30 minutes • Normal or 24-hour urgent.</p>
                  </div>
                  <div className="mt-5 flex flex-col gap-2">
                    <Link href="/book-consultation" className="btn-gold py-2.5 text-xs">Book a Consultation <ArrowRight className="h-3.5 w-3.5" /></Link>
                    <Link href="/services" className="text-center text-xs text-gold hover:underline">View all {""}services</Link>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div className="fixed inset-0 z-[60] xl:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close menu" className="absolute inset-0 bg-brown/30 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
            <motion.div
              role="dialog" aria-modal="true" aria-label="Site menu"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 32 }}
              className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col overflow-y-auto border-l border-line bg-cream"
            >
              <div className="flex items-center justify-between border-b border-gold/10 px-5 py-4">
                <Image src="/images/logo/logo-saffron.png" alt="Astro Raj" width={1056} height={260} className="h-9 w-auto" />
                <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-full border border-gold/25 text-gold"><X className="h-5 w-5" /></button>
              </div>
              <ul className="flex-1 px-3 py-4">
                {nav.map((item, i) => (
                  <motion.li key={item.href} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                    {item.submenu ? (
                      <>
                        <button onClick={() => setMobileServices((v) => !v)} aria-expanded={mobileServices}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-3.5 font-[family-name:var(--font-display)] text-2xl text-ivory">
                          {item.label}<ChevronDown className={`h-5 w-5 text-gold transition ${mobileServices ? "rotate-180" : ""}`} />
                        </button>
                        <AnimatePresence initial={false}>
                          {mobileServices && (
                            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pl-3">
                              <li><Link href="/services" className="block rounded-lg px-3 py-2 text-sm text-gold">All services</Link></li>
                              {item.submenu.map((s) => (
                                <li key={s.href}><Link href={s.href} className="block rounded-lg px-3 py-2 text-sm text-lavender hover:text-gold">{s.label}</Link></li>
                              ))}
                            </motion.ul>
                          )}
                        </AnimatePresence>
                      </>
                    ) : (
                      <Link href={item.href} className={`block rounded-xl px-3 py-3.5 font-[family-name:var(--font-display)] text-2xl ${isActive(item.href) ? "text-gold" : "text-ivory"}`}>{item.label}</Link>
                    )}
                  </motion.li>
                ))}
              </ul>
              <div className="space-y-3 border-t border-gold/10 p-5">
                <Link href="/book-consultation" className="btn-gold w-full">Book Consultation with Rajat Thakur</Link>
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full"><MessageCircle className="h-4 w-4" />WhatsApp Rajat Thakur</a>
                <a href={`tel:${cleanPhone}`} className="block text-center text-sm text-lavender">{phone}</a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <CartDrawer />
    </header>
  );
}

function CartDrawer() {
  const { lines, open, setOpen, subtotal, setQty, remove } = useCart();
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button aria-label="Close cart" className="absolute inset-0 bg-brown/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.aside role="dialog" aria-modal="true" aria-label="Your cart"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 32 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-line bg-cream">
            <div className="flex items-center justify-between border-b border-gold/10 px-6 py-5">
              <p className="font-[family-name:var(--font-display)] text-2xl">Your Sacred Cart</p>
              <button onClick={() => setOpen(false)} aria-label="Close cart" className="grid h-10 w-10 place-items-center rounded-full border border-gold/25 text-gold"><X className="h-5 w-5" /></button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <ShoppingBag className="h-10 w-10 text-gold" />
                <p className="text-lavender">Your cart is empty.</p>
                <div className="flex gap-2">
                  <Link href="/shop" onClick={() => setOpen(false)} className="btn-gold text-xs">Visit the Shop</Link>
                  <Link href="/courses" onClick={() => setOpen(false)} className="btn-ghost text-xs">Browse Courses</Link>
                </div>
              </div>
            ) : (
              <>
                <ul className="flex-1 divide-y divide-gold/10 overflow-y-auto px-6">
                  {lines.map((l) => (
                    <li key={l.kind + l.slug} className="flex gap-4 py-4">
                      <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/15 bg-midnight">
                        {l.image && <Image src={l.image} alt="" fill sizes="80px" className="object-cover" />}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={`/${l.kind === "course" ? "courses" : "shop"}/${l.slug}`} onClick={() => setOpen(false)} className="line-clamp-2 text-sm font-medium hover:text-gold">{l.name}</Link>
                        <span className="mt-1 text-sm text-gold-bright">{inr(l.price)}</span>
                        <div className="mt-auto flex items-center justify-between pt-2">
                          {l.kind === "product" ? (
                            <div className="flex items-center rounded-full border border-gold/20">
                              <button aria-label="Decrease quantity" onClick={() => setQty(l.kind, l.slug, l.qty - 1)} className="h-8 w-8 text-gold">−</button>
                              <span className="w-6 text-center text-sm" aria-live="polite">{l.qty}</span>
                              <button aria-label="Increase quantity" onClick={() => setQty(l.kind, l.slug, l.qty + 1)} className="h-8 w-8 text-gold">+</button>
                            </div>
                          ) : <span className="chip">Course enrolment</span>}
                          <button onClick={() => remove(l.kind, l.slug)} className="text-xs text-lavender underline-offset-2 hover:text-danger hover:underline">Remove</button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="space-y-3 border-t border-gold/10 p-6">
                  <div className="flex items-center justify-between"><span className="text-lavender">Subtotal</span><span className="font-[family-name:var(--font-display)] text-2xl text-gold-bright">{inr(subtotal)}</span></div>
                  <p className="text-xs text-lavender">Shipping and any coupon are calculated at checkout. Prices are re-verified on our server.</p>
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn-gold w-full">Secure Checkout</Link>
                  <Link href="/cart" onClick={() => setOpen(false)} className="block text-center text-xs text-gold hover:underline">View full cart</Link>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
