"use client";
import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";

export default function ContactForm() {
  const [f, setF] = useState({ name: "", email: "", phone: "", subject: "Personal consultation", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy"); setMsg(""); setErrors({});
    try {
      const r = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "contact", ...f }) });
      const d = await r.json();
      if (!r.ok) { setMsg(d.error); setErrors(d.fields ?? {}); setState("idle"); return; }
      setState("done");
    } catch { setMsg("Network error — please try again."); setState("idle"); }
  }

  if (state === "done") return (
    <div role="status" className="py-10 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold text-midnight"><Check className="h-6 w-6" /></div>
      <p className="mt-5 font-[family-name:var(--font-display)] text-2xl">Message received. Hari Om!</p>
      <p className="mt-2 text-sm text-lavender">Our Rishikesh team will get back to you shortly.</p>
    </div>
  );

  const err = (k: string) => errors[k] && <p role="alert" className="mt-1 text-xs text-danger">{errors[k]}</p>;
  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2" noValidate>
      <div><label htmlFor="c-name" className="label">Full name</label><input id="c-name" className="input" autoComplete="name" value={f.name} onChange={set("name")} required />{err("name")}</div>
      <div><label htmlFor="c-email" className="label">Email</label><input id="c-email" type="email" className="input" autoComplete="email" value={f.email} onChange={set("email")} />{err("email")}</div>
      <div><label htmlFor="c-phone" className="label">Phone / WhatsApp</label><input id="c-phone" type="tel" className="input" autoComplete="tel" value={f.phone} onChange={set("phone")} />{err("phone")}</div>
      <div><label htmlFor="c-subject" className="label">Regarding</label>
        <select id="c-subject" className="input" value={f.subject} onChange={set("subject")}>
          {["Personal consultation", "Kundli analysis", "Vastu consultation", "Pooja / Havan", "Mantra Diksha", "Gemstones & shop order", "Academy courses", "Other"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2"><label htmlFor="c-message" className="label">Message</label><textarea id="c-message" rows={5} className="input" value={f.message} onChange={set("message")} required />{err("message")}</div>
      <input tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={f.website} onChange={set("website")} name="website" />
      {msg && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 p-3 text-sm text-danger sm:col-span-2">{msg}</p>}
      <button type="submit" disabled={state === "busy"} className="btn-gold sm:col-span-2">{state === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send Message</button>
    </form>
  );
}
