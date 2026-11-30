"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Calculator, Info, Lock, Printer, Sparkles } from "lucide-react";
import PlaceSearch, { type Place } from "./PlaceSearch";
import NorthIndianChart from "./NorthIndianChart";
import type { ChartResult } from "@/lib/kundli/engine";
import { NAKSHATRAS, SIGNS, SIGNS_SA, fmtDeg } from "@/lib/kundli/engine";

export default function KundliTool() {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState<Place | null>(null);
  const [chart, setChart] = useState<ChartResult | null>(null);
  const [tab, setTab] = useState<"D1" | "D9">("D1");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function calculate(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (!date || !time || !place) { setErr("Please enter date, time and select your place of birth from the list."); return; }
    setBusy(true);
    try {
      // Calculated entirely in the browser — birth details never leave this device.
      const { calculateChart } = await import("@/lib/kundli/engine");
      const res = calculateChart({ date, time, timeZone: place.timezone, latitude: place.latitude, longitude: place.longitude });
      setChart(res); setTab("D1");
      try { sessionStorage.setItem("astroraj_birth", JSON.stringify({ date, time, place })); } catch { /* ignore */ }
      requestAnimationFrame(() => document.getElementById("kundli-result")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (e2) {
      setErr((e2 as Error).message || "Could not calculate this chart.");
    } finally { setBusy(false); }
  }

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="space-y-10">
      <form onSubmit={calculate} className="card-cosmic grid gap-5 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-[1fr_1fr_1fr_1.4fr_auto] lg:items-end" noValidate>
        <div><label htmlFor="k-name" className="label">Name (optional)</label><input id="k-name" className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        <div><label htmlFor="k-date" className="label">Date of birth</label><input id="k-date" type="date" required min="1900-01-01" max="2100-12-31" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label htmlFor="k-time" className="label">Time of birth</label><input id="k-time" type="time" required className="input" value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <div><label htmlFor="k-place" className="label">Place of birth</label><PlaceSearch id="k-place" value={place} onChange={setPlace} required /></div>
        <button type="submit" disabled={busy} className="btn-gold h-[46px] whitespace-nowrap"><Calculator className="h-4 w-4" />Generate Kundli</button>
        {err && <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-5">{err}</p>}
        <p className="flex items-center gap-2 text-xs text-lavender sm:col-span-2 lg:col-span-5"><Lock className="h-3.5 w-3.5 text-gold" />Your chart is calculated on your device. Birth details are not sent to or stored by Astro Raj unless you choose to book a reading.</p>
      </form>

      <AnimatePresence>
        {chart && (
          <motion.section id="kundli-result" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="scroll-mt-28 space-y-8 print:text-black" aria-label="Calculated birth chart">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="eyebrow">Automated calculation</p>
                <h2 className="display-md mt-2">{name ? `${name}'s` : "Your"} Janma Kundli</h2>
                <p className="mt-2 text-sm text-lavender">{chart.input.date} · {chart.input.time} ({chart.input.timeZone}) · {place?.label}</p>
              </div>
              <button type="button" onClick={() => window.print()} className="btn-ghost print:hidden"><Printer className="h-4 w-4" />Print / Save PDF</button>
            </div>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,460px)_1fr]">
              <div className="card-cosmic p-5">
                <div role="tablist" aria-label="Chart type" className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-gold/20 p-1">
                  {(["D1", "D9"] as const).map((t) => (
                    <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full py-2 text-sm transition ${tab === t ? "bg-gold text-midnight" : "text-lavender hover:text-ivory"}`}>
                      {t === "D1" ? "Rashi (D1)" : "Navamsa (D9)"}
                    </button>
                  ))}
                </div>
                <NorthIndianChart key={tab} positions={chart.positions} lagnaSign={chart.lagnaSign} mode={tab} />
              </div>

              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    ["Lagna (Ascendant)", `${SIGNS[chart.lagnaSign]} · ${SIGNS_SA[chart.lagnaSign]}`],
                    ["Moon Nakshatra", `${chart.moonNakshatra.name} · Pada ${chart.moonNakshatra.pada}`],
                    ["Current Mahadasha", chart.currentDasha ? `${chart.currentDasha.lord} (until ${fmtDate(chart.currentDasha.end)})` : "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-2xl border border-gold/15 bg-cosmic/60 p-4"><p className="text-[11px] uppercase tracking-[0.14em] text-lavender">{k}</p><p className="mt-1.5 font-[family-name:var(--font-display)] text-xl text-gold-bright">{v}</p></div>
                  ))}
                </div>
                <div className="overflow-x-auto rounded-2xl border border-gold/15">
                  <table className="w-full min-w-[560px] text-sm">
                    <caption className="sr-only">Planetary positions (sidereal, Lahiri)</caption>
                    <thead className="bg-cosmic text-left text-[11px] uppercase tracking-[0.12em] text-lavender">
                      <tr><th className="px-4 py-3">Graha</th><th className="px-4 py-3">Sign</th><th className="px-4 py-3">Degree</th><th className="px-4 py-3">Nakshatra</th><th className="px-4 py-3">House</th><th className="px-4 py-3">D9</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gold/10">
                      {chart.positions.map((p) => (
                        <tr key={p.name} className="hover:bg-gold/[0.04]">
                          <td className="px-4 py-2.5 font-semibold">{p.name}{p.retrograde && p.name !== "Rahu" && p.name !== "Ketu" && <span className="ml-1 text-xs text-gold" title="Retrograde">(R)</span>}</td>
                          <td className="px-4 py-2.5">{SIGNS[p.sign]}</td>
                          <td className="px-4 py-2.5 tabular-nums">{fmtDeg(p.degreeInSign)}</td>
                          <td className="px-4 py-2.5">{NAKSHATRAS[p.nakshatra]} {p.pada}</td>
                          <td className="px-4 py-2.5">{p.house}</td>
                          <td className="px-4 py-2.5">{SIGNS[p.navamsaSign]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <details className="rounded-2xl border border-gold/15 p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-gold">Vimshottari Mahadasha timeline</summary>
                  <ol className="mt-3 grid gap-2 sm:grid-cols-2">
                    {chart.dasha.map((d) => (
                      <li key={d.start} className={`flex justify-between rounded-lg px-3 py-2 text-sm ${chart.currentDasha?.start === d.start ? "bg-gold/15 text-ivory" : "text-lavender"}`}>
                        <span>{d.lord}</span><span className="tabular-nums">{fmtDate(d.start)} – {fmtDate(d.end)}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center rounded-[var(--radius-card)] border border-gold/30 bg-gradient-to-r from-purple-deep/70 to-cosmic p-6 sm:p-8 print:hidden">
              <div className="flex gap-4">
                <Info className="mt-1 h-5 w-5 shrink-0 text-gold" />
                <div className="text-sm text-lavender">
                  <p className="font-semibold text-ivory">This is an automated calculation, not a reading.</p>
                  <p className="mt-1">Positions are computed with the astronomy-engine library (accuracy about one arc-minute), sidereal Lahiri ayanamsa ({chart.ayanamsa.toFixed(3)}°), mean lunar nodes and whole-sign houses. Interpretation — yogas, dosha cancellations, dasha effects and remedies — is given only by Astrologer Rajat Thakur in a personal consultation, after he verifies the chart himself.</p>
                </div>
              </div>
              <Link href="/book-consultation?service=kundli-analysis&mode=online" className="btn-gold whitespace-nowrap"><Sparkles className="h-4 w-4" />Get Rajat Thakur&apos;s Interpretation</Link>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
