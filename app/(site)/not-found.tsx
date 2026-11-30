import Link from "next/link";
import SacredGeometry from "@/components/motion/SacredGeometry";

export default function NotFound() {
  return (
    <section className="relative grid min-h-[80vh] place-items-center overflow-hidden bg-cosmic-radial px-5 pt-24 text-center">
      <SacredGeometry className="absolute h-[600px] w-[600px] text-gold/10" />
      <div className="relative">
        <p className="eyebrow">404 · Lost among the stars</p>
        <h1 className="display-lg mt-4">This page has moved to another constellation</h1>
        <p className="lead mx-auto mt-4 max-w-lg">The page you are looking for does not exist. Let us guide you back.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link href="/" className="btn-gold">Return Home</Link><Link href="/services" className="btn-ghost">Explore Services</Link></div>
      </div>
    </section>
  );
}
