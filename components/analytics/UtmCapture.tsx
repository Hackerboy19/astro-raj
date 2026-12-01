"use client";
import { useEffect } from "react";

/** Stores first-touch campaign parameters (utm_*) for 30 days so paid orders can be attributed to campaigns. */
export default function UtmCapture() {
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const source = p.get("utm_source") || (p.get("gclid") ? "google" : p.get("fbclid") ? "facebook" : "");
      if (!source || document.cookie.includes("ar_utm=")) return;
      const v = { source, medium: p.get("utm_medium") || (p.get("gclid") ? "cpc" : ""), campaign: p.get("utm_campaign") || "", landing: window.location.pathname };
      document.cookie = `ar_utm=${encodeURIComponent(JSON.stringify(v))}; Max-Age=${60 * 60 * 24 * 30}; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    } catch { /* ignore */ }
  }, []);
  return null;
}
