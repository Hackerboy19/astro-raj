"use client";
/** Cinematic hero reveal: mandala blooms, portrait unmasks from below, orbit ring fades in, floating plaques settle. */
import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import SacredGeometry from "@/components/motion/SacredGeometry";
import Orbits from "@/components/motion/Orbits";

export default function HeroVisual({ years }: { years: number }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-h='halo']", { scale: 0.6, opacity: 0, duration: 1.8 })
        .from("[data-h='mandala']", { scale: 0.75, opacity: 0, rotate: -40, duration: 2.2 }, "<0.1")
        .from("[data-h='orbits']", { opacity: 0, duration: 1.6 }, "<0.4")
        .fromTo("[data-h='portrait']", { clipPath: "inset(100% 0% 0% 0%)", y: 40 }, { clipPath: "inset(0% 0% 0% 0%)", y: 0, duration: 1.6, ease: "expo.out" }, "<0.1")
        .from("[data-h='plaque']", { y: 24, opacity: 0, stagger: 0.15, duration: 0.9 }, "-=0.8");
      // gentle idle float
      gsap.to("[data-h='portrait']", { y: -8, duration: 4, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 2.4 });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative mx-auto aspect-[4/5] w-full max-w-[560px]">
      <div data-h="halo" className="absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(216,185,120,0.38),rgba(73,52,111,0.25)_45%,transparent_70%)] blur-2xl" />
      <div data-h="mandala" className="absolute inset-0 text-gold/45">
        <SacredGeometry className="h-full w-full" />
      </div>
      <div data-h="orbits" className="absolute inset-x-[-10%] bottom-[2%] h-[46%] opacity-70">
        <Orbits className="h-full w-full" />
      </div>
      <div data-h="portrait" className="absolute inset-x-[6%] bottom-0 top-[6%]">
        <Image
          src="/images/astrologer-rajat-thakur.png"
          alt="Astrologer Rajat Thakur, Shri Vidya Sadhak, in contemplation"
          fill priority sizes="(min-width:1024px) 520px, 90vw"
          className="object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
        />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-midnight to-transparent" />
      </div>
      <div data-h="plaque" className="absolute left-0 top-[18%] hidden rounded-2xl border border-gold/30 bg-midnight/75 px-4 py-3 backdrop-blur-md sm:block">
        <p className="font-[family-name:var(--font-display)] text-3xl text-gold-bright">{years}+ Years</p>
        <p className="text-[11px] uppercase tracking-[0.16em] text-lavender">Vedic Experience</p>
      </div>
      <div data-h="plaque" className="absolute bottom-[12%] right-0 rounded-2xl border border-gold/30 bg-midnight/75 px-4 py-3 backdrop-blur-md">
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold">ॐ Rishikesh Ashram</p>
        <p className="text-sm text-ivory">Muni Ki Reti, Uttarakhand</p>
      </div>
    </div>
  );
}
