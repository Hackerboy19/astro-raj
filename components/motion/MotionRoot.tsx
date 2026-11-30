"use client";
/**
 * Global GSAP + ScrollTrigger orchestration.
 * Declarative hooks in markup:
 *   data-reveal                 fade/slide in when scrolled into view (batched, staggered)
 *   data-reveal="scale"         gentle scale-in variant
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

        if (!motion) {
          root.classList.remove("js-motion");
          gsap.set(revealEls, { clearProps: "all", opacity: 1, y: 0 });
          countEls.forEach((el) => (el.textContent = fmt.format(Number(el.dataset.count)) + (el.dataset.suffix ?? "")));
          return;
        }

        // Batched reveals
        ScrollTrigger.batch(revealEls, {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, {
              opacity: 1, y: 0, scale: 1, duration: 1.1, ease: "power3.out",
              stagger: { each: 0.09 },
              delay: (i, el: HTMLElement) => Number(el.dataset.revealDelay ?? 0) || i * 0,
              overwrite: true,
            }),
        });
        revealEls.filter((el) => el.dataset.reveal === "scale").forEach((el) => gsap.set(el, { scale: 0.94 }));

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

        // Parallax (desktop pointer devices only — keeps mobile smooth)
        if (desktop) {
          gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
            const amt = Number(el.dataset.parallax || 0.15);
            gsap.fromTo(el, { yPercent: -amt * 50 }, {
              yPercent: amt * 50, ease: "none",
              scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: 0.6 },
            });
          });
        }
      },
    );

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => { window.clearTimeout(refresh); mm.revert(); };
  }, [pathname]);

  return null;
}
