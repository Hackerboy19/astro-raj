import type { Metadata } from "next";
import { BadgeCheck, XCircle } from "lucide-react";
import { db } from "@/lib/server/db";
import { getCourse } from "@/lib/content";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Certificate verification", robots: { index: false, follow: true } };

export default async function VerifyCertificate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sql = db();
  const [c] = sql ? await sql<{ id: string; name: string; course_slug: string; issued_at: Date; revoked: boolean }[]>`select * from certificates where id = ${id}` : [];
  const valid = c && !c.revoked;
  return (
    <section className="grid min-h-[80vh] place-items-center bg-cosmic-radial px-5 pt-28">
      <div className="card-cosmic w-full max-w-lg p-8 text-center">
        {valid ? <BadgeCheck className="mx-auto h-12 w-12 text-success" /> : <XCircle className="mx-auto h-12 w-12 text-danger" />}
        <p className="eyebrow mt-5">Astro Raj Vedic Academy</p>
        <h1 className="display-md mt-2">{valid ? "Valid certificate" : c?.revoked ? "Certificate revoked" : "Certificate not found"}</h1>
        {valid && <p className="mt-4 text-lavender"><strong className="text-ivory">{c.name}</strong> completed <strong className="text-ivory">{getCourse(c.course_slug)?.title}</strong> on {new Date(c.issued_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.</p>}
        {c?.revoked && <p className="mt-4 text-sm text-lavender">This certificate has been revoked by Astro Raj Vedic Academy and is no longer valid.</p>}
        <p className="mt-3 font-mono text-xs text-gold">{id}</p>
        {valid && <a href={`/api/certificates/${c.id}`} className="btn-ghost mt-6">View certificate PDF</a>}
      </div>
    </section>
  );
}
