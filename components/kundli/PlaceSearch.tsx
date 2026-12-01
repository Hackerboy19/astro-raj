"use client";
import { useEffect, useId, useRef, useState } from "react";
import { MapPin, Loader2 } from "lucide-react";

export type Place = { name: string; label: string; latitude: number; longitude: number; timezone: string; country?: string };

/** Accessible birthplace combobox backed by /api/geocode (Open-Meteo geocoding). */
export default function PlaceSearch({ value, onChange, required, id: idProp }: { value: Place | null; onChange: (p: Place | null) => void; required?: boolean; id?: string }) {
  const genId = useId();
  const id = idProp ?? genId;
  const [q, setQ] = useState(value?.label ?? "");
  const [items, setItems] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const timer = useRef<number | undefined>(undefined);

  const [lastLabel, setLastLabel] = useState(value?.label);
  if (lastLabel !== value?.label) { setLastLabel(value?.label); setQ(value?.label ?? ""); }

  const search = (text: string) => {
    window.clearTimeout(timer.current);
    if (text.trim().length < 2) { setItems([]); setOpen(false); return; }
    timer.current = window.setTimeout(async () => {
      setLoading(true); setErr("");
      try {
        const r = await fetch(`/api/geocode?q=${encodeURIComponent(text.trim())}`);
        const data = (await r.json()) as { results?: Place[]; error?: string };
        if (!r.ok) throw new Error(data.error || "Search failed");
        setItems(data.results ?? []); setOpen(true); setActive(0);
      } catch {
        setErr("Place search is unavailable right now. Please try again.");
      } finally { setLoading(false); }
    }, 280);
  };

  const pick = (p: Place) => { onChange(p); setQ(p.label); setOpen(false); };

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
        <input
          id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list" autoComplete="off" required={required}
          className="input pl-10" placeholder="Start typing your city of birth…" value={q}
          onChange={(e) => { setQ(e.target.value); onChange(null); search(e.target.value); }}
          onKeyDown={(e) => {
            if (!open || !items.length) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            if (e.key === "Enter") { e.preventDefault(); pick(items[active]); }
            if (e.key === "Escape") setOpen(false);
          }}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        />
        {loading && <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gold" />}
      </div>
      {open && items.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-gold/25 bg-cosmic p-1 shadow-2xl">
          {items.map((p, i) => (
            <li key={`${p.latitude},${p.longitude}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }} onMouseEnter={() => setActive(i)}
              className={`cursor-pointer rounded-lg px-3 py-2.5 text-sm ${i === active ? "bg-gold/15 text-ivory" : "text-lavender"}`}>
              {p.label}<span className="ml-2 text-[11px] text-lavender">{p.latitude.toFixed(2)}, {p.longitude.toFixed(2)} · {p.timezone}</span>
            </li>
          ))}
        </ul>
      )}
      {open && !loading && items.length === 0 && q.length > 1 && <p className="mt-2 text-xs text-lavender">No matching place found. Try the nearest larger town.</p>}
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
      {value && <p className="mt-1.5 text-[11px] text-lavender">Selected: {value.latitude.toFixed(4)}°, {value.longitude.toFixed(4)}° · Time zone {value.timezone}</p>}
    </div>
  );
}
