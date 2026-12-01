"use client";
import { useState } from "react";

export type OptIn = { marketingEmail: boolean; marketingWhatsapp: boolean };
export const useOptIn = () => useState<OptIn>({ marketingEmail: false, marketingWhatsapp: false });

/** Optional marketing consent — never pre-ticked and never required to purchase (DPDP Act / TRAI). */
export default function MarketingOptIn({ value, onChange, className = "" }: { value: OptIn; onChange: (v: OptIn) => void; className?: string }) {
  return (
    <fieldset className={`space-y-1.5 text-xs text-lavender ${className}`}>
      <legend className="sr-only">Optional updates</legend>
      <label className="flex gap-2.5">
        <input type="checkbox" checked={value.marketingEmail} onChange={(e) => onChange({ ...value, marketingEmail: e.target.checked })} className="mt-0.5 accent-[#a95732]" />
        <span>Email me occasional guidance, festival dates and offers from Astro Raj (optional, unsubscribe any time).</span>
      </label>
      <label className="flex gap-2.5">
        <input type="checkbox" checked={value.marketingWhatsapp} onChange={(e) => onChange({ ...value, marketingWhatsapp: e.target.checked })} className="mt-0.5 accent-[#a95732]" />
        <span>Send me updates and offers on WhatsApp (optional).</span>
      </label>
    </fieldset>
  );
}
