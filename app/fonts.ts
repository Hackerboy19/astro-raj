import localFont from "next/font/local";

/** Self-hosted (OFL) fonts via next/font: preloaded, subset to Latin, with metric-matched fallbacks (no CLS). */
export const cormorant = localFont({
  src: [
    { path: "./fonts/cormorant-garamond-latin-wght-normal.woff2", weight: "300 700", style: "normal" },
    { path: "./fonts/cormorant-garamond-latin-wght-italic.woff2", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant", display: "swap", fallback: ["Georgia", "serif"],
});
export const manrope = localFont({
  src: [{ path: "./fonts/manrope-latin-wght-normal.woff2", weight: "200 800", style: "normal" }],
  variable: "--font-manrope", display: "swap", fallback: ["system-ui", "sans-serif"],
});
export const cinzel = localFont({
  src: [
    { path: "./fonts/cinzel-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/cinzel-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-cinzel", display: "swap", preload: false, fallback: ["Georgia", "serif"],
});
