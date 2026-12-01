"use client";
/**
 * Global GSAP + ScrollTrigger orchestration.
 * Declarative hooks in markup:
 *   data-reveal                 rise in when scrolled into view (batched, staggered)
 *   data-reveal="left|right"    slide in from the side · "scale" settle in · "fade" opacity only
 *   data-stagger                reveal the element's children one after another (cards, lists)
 *   data-split                  heading words rise from clipped lines (markup from <SplitText>)
 *   data-mask[="side"]          image wipe reveal with a slow zoom settle
 *   data-parallax="0.15"        scrubbed vertical parallax (fraction of element height)
 *   data-count="10000"          animated statistic (data-suffix="+")
 *   data-draw                   SVG stroke draw-on (paths inside)
 * Everything is disabled under prefers-reduced-motion, and parallax is skipped on touch/mobile.
 */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const fmt = new Intl.NumberFormat("en-US");

/** Once an entrance has played, hand the element back to CSS so hover/translate utilities work again. */
const settle = (els: Element[] | Element) => {
  const list = Array.isArray(els) ? els : [els];
  list.forEach((el) => el.classList.add("rv-done"));
  gsap.set(list, { clearProps: "transform,translate,rotate,scale,opacity" });
};

export default function MotionRoot() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    (window as unknown as { __revealReady?: boolean }).__revealReady = true;
    const mm = gsap.matchMedia();

    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)", desktop: "(min-width: 1024px) and (pointer: fine)" },
      (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; reduce: boolean; desktop: boolean };

        const revealEls = gsap.utils.toArray<HTMLElement>("[data-reveal]");
        const countEls = gsap.utils.toArray<HTMLElement>("[data-count]");
        const staggerEls = gsap.utils.toArray<HTMLElement>("[data-stagger]");
        const splitEls = gsap.utils.toArray<HTMLElement>("[data-split]");

        if (!motion) {
          root.classList.remove("js-motion");
          gsap.set(revealEls, { clearProps: "all", opacity: 1, y: 0 });
          staggerEls.forEach((el) => gsap.set(el.children, { clearProps: "all" }));
          splitEls.forEach((el) => el.classList.add("is-in"));
          countEls.forEach((el) => (el.textContent = fmt.format(Number(el.dataset.count)) + (el.dataset.suffix ?? "")));
          return;
        }

        // Batched reveals
        ScrollTrigger.batch(revealEls, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1, x: 0, y: 0, scale: 1, duration: 0.9, ease: "power3.out",
              stagger: { each: 0.09 },
              delay: (i, el: HTMLElement) => Number(el.dataset.revealDelay ?? 0) || i * 0,
              overwrite: true,
              onComplete: () => settle(batch),
            }),
        });

        // Bottom-of-page safety net: elements in the last strip of a page can never reach the "top 88%" line,
        // so reveal whatever is still pending once the visitor reaches the end.
        // Checked against the live document height, so accordions or late content can't move the goalposts.
        let endRaf = 0;
        const revealRest = () => {
          endRaf = 0;
          if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 8) return;
          const pending = [...revealEls, ...staggerEls.flatMap((el) => Array.from(el.children) as HTMLElement[])].filter((el) => !el.classList.contains("rv-done"));
          if (pending.length) gsap.to(pending, { opacity: 1, x: 0, y: 0, scale: 1, duration: 0.7, ease: "power3.out", stagger: 0.05, overwrite: true, onComplete: () => settle(pending) });
        };
        const onEndScroll = () => { if (!endRaf) endRaf = requestAnimationFrame(revealRest); };
        window.addEventListener("scroll", onEndScroll, { passive: true });

        // Re-measure trigger positions whenever the page height changes (FAQ accordion, carousel, late images)
        let refreshTimer = 0;
        let lastHeight = document.documentElement.scrollHeight;
        const ro = new ResizeObserver(() => {
          const h = document.documentElement.scrollHeight;
          if (Math.abs(h - lastHeight) < 2) return;
          lastHeight = h;
          window.clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
        });
        ro.observe(document.body);

        // Staggered children (cards, lists, markers)
        staggerEls.forEach((el) => {
          gsap.to(el.children, {
            opacity: 1, y: 0, duration: 0.75, ease: "power3.out", stagger: Number(el.dataset.stagger) || 0.08,
            scrollTrigger: { trigger: el, start: "top 86%", once: true },
            onComplete: () => settle(Array.from(el.children)),
          });
        });

        // Word reveals: CSS transitions do the work; we only flip a class when the heading enters
        const io = new IntersectionObserver((entries) => entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
        }), { rootMargin: "0px 0px -6% 0px" });
        splitEls.forEach((el) => io.observe(el));
        // Safety net for very fast scrolling/jumps: anything already above the fold line is revealed
        let raf = 0;
        const sweep = () => { raf = 0; splitEls.forEach((el) => { if (!el.classList.contains("is-in") && el.getBoundingClientRect().top < window.innerHeight * 0.94) el.classList.add("is-in"); }); };
        const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep); };
        window.addEventListener("scroll", onScroll, { passive: true });

        // Statistics count-up
        countEls.forEach((el) => {
          const target = Number(el.dataset.count);
          const obj = { v: 0 };
          el.textContent = "0" + (el.dataset.suffix ?? "");
          ScrollTrigger.create({
            trigger: el, start: "top 90%", once: true,
            onEnter: () => gsap.to(obj, {
              v: target, duration: target > 1000 ? 2.4 : 1.6, ease: "power2.out",
              onUpdate: () => (el.textContent = fmt.format(Math.round(obj.v)) + (el.dataset.suffix ?? "")),
            }),
          });
        });

        // Image mask transitions: wrapper reveals with a clip-path wipe while the image settles from a slight zoom
        gsap.utils.toArray<HTMLElement>("[data-mask]").forEach((el) => {
          const img = el.querySelector("img");
          const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } });
          tl.fromTo(el, { clipPath: el.dataset.mask === "side" ? "inset(0 100% 0 0)" : "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.out" });
          if (img) tl.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 0);
        });

        // SVG draw-on
        gsap.utils.toArray<SVGElement>("[data-draw]").forEach((svg) => {
          const paths = svg.querySelectorAll<SVGGeometryElement>("path, line, polyline, polygon, circle, rect");
          paths.forEach((p) => {
            const len = typeof p.getTotalLength === "function" ? p.getTotalLength() : 400;
            gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
          });
          gsap.to(paths, {
            strokeDashoffset: 0, duration: 1.8, ease: "power2.inOut", stagger: 0.04,
            scrollTrigger: { trigger: svg, start: "top 85%", once: true },
          });
        });

        // Parallax (desktop pointer devices only — keeps mobile and tablets smooth)
        if (desktop) {
          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            const amt = Number(el.dataset.parallax || 0.15);
            gsap.fromTo(el, { yPercent: -amt * 50 }, {
              yPercent: amt * 50, ease: "none",
              scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: 0.6 },
            });
          });
        }
        return () => {
          io.disconnect(); ro.disconnect(); window.clearTimeout(refreshTimer);
          window.removeEventListener("scroll", onScroll); window.removeEventListener("scroll", onEndScroll);
          if (raf) cancelAnimationFrame(raf); if (endRaf) cancelAnimationFrame(endRaf);
        };
      },
    );

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { window.clearTimeout(refresh); mm.revert(); };
  }, [pathname]);

  return null;
}
