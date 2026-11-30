import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { adminConfigured, currentRole } from "@/lib/admin/auth";

export const metadata: Metadata = { title: "Admin Login", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLogin() {
  if (await currentRole()) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-cosmic-radial px-5">
      <div className="card-cosmic w-full max-w-sm p-8">
        <Image src="/images/logo/logo-saffron.png" alt="Astro Raj" width={1056} height={260} className="mx-auto h-10 w-auto" />
        <h1 className="mt-6 text-center font-[family-name:var(--font-display)] text-3xl">Admin Portal</h1>
        {adminConfigured() ? <LoginForm /> : (
          <p className="mt-6 rounded-xl border border-gold/25 bg-gold/[0.06] p-4 text-sm text-lavender">Admin access is not configured. Set <code className="text-gold">ADMIN_PASSWORD</code> and <code className="text-gold">ADMIN_SESSION_SECRET</code> (32+ characters) in the hosting environment, then redeploy.</p>
        )}
      </div>
    </main>
  );
}
