"use client";
/** Animated 5-step consultation journey: a gold progress line draws as you scroll, steps light up in sequence. */
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CalendarClock, CreditCard, PhoneCall, ScrollText, Video } from "lucide-react";

const STEPS = [
  { icon: Video, title: "Choose Consultation Mode", text: "Select Audio or Video call and choose duration (15 or 30 minutes) based on the depth of your questions." },
  { icon: CalendarClock, title: "Select Urgency & Date Slot", text: "Pick standard turnaround (7–15 days) or Urgent Consultation (within 24 hours), then select your preferred time slot." },
  { icon: ScrollText, title: "Enter Birth Particulars", text: "Provide accurate Date of Birth, Time of Birth, and Place of Birth along with your main queries for prior chart preparation." },
  { icon: CreditCard, title: "Secure Checkout", text: "Complete payment smoothly through Razorpay using UPI, Cards, Net Banking, or Wallets with instant digital confirmation." },
  { icon: PhoneCall, title: "Direct 1-on-1 Consultation", text: "Rajat Thakur connects with you directly at the appointed time with personalized chart findings, remedies, and dedicated Q&A." },
];

export default function BookingSteps() {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (!ref.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-line]", { scaleX: 0, scaleY: 0 }, {
        scaleX: 1, scaleY: 1, ease: "none",
        scrollTrigger: { trigger: ref.current, start: "top 75%", end: "bottom 55%", scrub: 0.5 },
      });
      gsap.utils.toArray<HTMLElement>("[data-step]").forEach((el, i) => {
        gsap.from(el, { opacity: 0, y: 30, duration: 0.9, ease: "power3.out", delay: i * 0.06, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        ScrollTrigger.create({ trigger: el, start: "top 65%", onEnter: () => el.classList.add("is-lit"), onLeaveBack: () => el.classList.remove("is-lit") });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <ol ref={ref} className="relative grid gap-6 lg:grid-cols-5 lg:gap-4">
      <span aria-hidden data-line className="absolute left-7 top-0 h-full w-px origin-top bg-gradient-to-b from-gold via-gold/60 to-transparent lg:left-0 lg:top-7 lg:h-px lg:w-full lg:origin-left lg:bg-gradient-to-r" />
      {STEPS.map((s, i) => (
        <li key={s.title} data-step className="group relative flex gap-5 lg:flex-col lg:gap-6 [&.is-lit_.step-orb]:border-gold [&.is-lit_.step-orb]:bg-gold [&.is-lit_.step-orb]:text-midnight [&.is-lit_.step-orb]:shadow-[var(--shadow-glow)]">
          <span className="step-orb relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border border-gold/40 bg-midnight text-gold transition-all duration-700">
            <s.icon className="h-5 w-5" />
          </span>
          <div className="card-cosmic flex-1 p-5">
            <p className="font-[family-name:var(--font-label)] text-[11px] tracking-[0.24em] text-gold">STEP {String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl leading-snug">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-lavender">{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
