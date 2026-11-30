"use client";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";

export default function WhatsAppFab({ href }: { href: string }) {
  const p = usePathname();
  if (p.startsWith("/admin") || p.startsWith("/checkout")) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with Rajat Thakur on WhatsApp"
      className="fixed bottom-24 right-4 z-40 hidden sm:grid h-14 w-14 place-items-center rounded-full bg-[#1f8f55] text-white shadow-[0_12px_30px_-8px_rgba(31,143,85,0.7)] ring-1 ring-white/20 transition hover:scale-105 sm:bottom-24 sm:right-7"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
      <MessageCircle className="h-6 w-6" />
    </a>
  );
}
