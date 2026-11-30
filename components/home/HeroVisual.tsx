/**
 * Cinematic hero reveal (pure CSS keyframes — paints correctly before hydration, protects LCP):
 * halo + mandala bloom, portrait unmasks from below then floats, orbit ring fades in, plaques settle.
 */
import Image from "next/image";
import SacredGeometry from "@/components/motion/SacredGeometry";
import Orbits from "@/components/motion/Orbits";
import ZodiacWheel from "@/components/motion/ZodiacWheel";

export default function HeroVisual({ years }: { years: number }) {
  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[560px]">
      <div className="bloom-in absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(216,185,120,0.38),rgba(73,52,111,0.25)_45%,transparent_70%)] blur-2xl" />
      <div className="bloom-in absolute -inset-[6%] text-gold/30" style={{ animationDelay: "0.05s" }}>
        <ZodiacWheel className="h-full w-full" />
      </div>
      <div className="bloom-in absolute inset-[10%] text-gold/40" style={{ animationDelay: "0.15s" }}>
        <SacredGeometry spin="rev" className="h-full w-full" />
      </div>
      <div className="fade-in absolute inset-x-[-10%] bottom-[2%] hidden h-[46%] opacity-70 sm:block" style={{ animationDelay: "0.6s" }}>
        <Orbits className="h-full w-full" />
      </div>
      <div className="unmask-in absolute inset-x-[6%] bottom-0 top-[6%]">
        <div className="float-y relative h-full w-full">
          <Image
            src="/images/astrologer-rajat-thakur.png"
            alt="Astrologer Rajat Thakur, Shri Vidya Sadhak, in contemplation"
            fill priority fetchPriority="high" sizes="(min-width:1024px) 520px, 90vw"
            className="object-contain object-bottom drop-shadow-[0_30px_60px_rgba(0,0,0,0.6)]"
          />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-midnight to-transparent" />
      </div>
      <div className="rise-in absolute left-0 top-[18%] hidden rounded-2xl border border-gold/30 bg-midnight/75 px-4 py-3 backdrop-blur-md sm:block" style={{ animationDelay: "1.2s" }}>
        <p className="font-[family-name:var(--font-display)] text-3xl text-gold-bright">{years}+ Years</p>
        <p className="text-[11px] uppercase tracking-[0.16em] text-lavender">Vedic Experience</p>
      </div>
      <div className="rise-in absolute bottom-[12%] right-0 rounded-2xl border border-gold/30 bg-midnight/75 px-4 py-3 backdrop-blur-md" style={{ animationDelay: "1.35s" }}>
        <p className="text-[11px] uppercase tracking-[0.16em] text-gold">ॐ Rishikesh Ashram</p>
        <p className="text-sm text-ivory">Muni Ki Reti, Uttarakhand</p>
      </div>
    </div>
  );
}
