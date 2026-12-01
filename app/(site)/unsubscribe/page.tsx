import type { Metadata } from "next";
import { verifyUnsubscribe } from "@/lib/server/consent";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Email preferences", robots: { index: false, follow: false } };

export default async function Unsubscribe({ searchParams }: { searchParams: Promise<{ e?: string; t?: string; done?: string }> }) {
  const { e = "", t = "", done } = await searchParams;
  const valid = e && verifyUnsubscribe(e, t);
  return (
    <section className="grid min-h-[70vh] place-items-center px-5 pt-28">
      <div className="card-cosmic w-full max-w-md p-8 text-center">
        <h1 className="display-md">{done ? "You are unsubscribed" : "Unsubscribe"}</h1>
        {done ? <p className="mt-3 text-sm text-lavender">You will no longer receive marketing emails or WhatsApp messages from Astro Raj. Messages about bookings or orders you make will still be sent.</p>
          : valid ? (
            <form method="post" action="/api/unsubscribe" className="mt-5">
              <p className="mb-5 text-sm text-lavender">Stop marketing emails and WhatsApp messages to <strong>{e}</strong>?</p>
              <input type="hidden" name="e" value={e} /><input type="hidden" name="t" value={t} /><input type="hidden" name="redirect" value="1" />
              <button className="btn-gold">Unsubscribe</button>
            </form>
          ) : <p className="mt-3 text-sm text-lavender">This link is not valid. Sign in to your account to change your preferences.</p>}
      </div>
    </section>
  );
}
