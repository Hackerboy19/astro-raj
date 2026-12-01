"use client";
import { useState } from "react";
import { Check, Loader2, Lock } from "lucide-react";
import { payWithRazorpay, verifyPayment } from "@/lib/razorpay-client";

export default function QuotePay({ id, token, label }: { id: string; token: string; label: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [err, setErr] = useState("");
  if (state === "done") return <p role="status" className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-4 text-sm text-success"><Check className="h-4 w-4" />Payment received. A confirmation has been sent to your email.</p>;
  return (
    <div>
      <button disabled={state === "busy"} className="btn-gold w-full" onClick={async () => {
        setState("busy"); setErr("");
        try {
          const r = await fetch("/api/service-bookings/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token }) });
          const d = await r.json(); if (!r.ok) throw new Error(d.error ?? "Could not start payment");
          const res = await payWithRazorpay({ ...d.payment, description: `Booking ${id}`, prefill: d.prefill });
          await verifyPayment("service", id, res); setState("done");
        } catch (e) { setErr((e as Error).message); setState("idle"); }
      }}>{state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}{label}</button>
      {err && <p role="alert" className="mt-3 text-sm text-danger">{err}</p>}
    </div>
  );
}
