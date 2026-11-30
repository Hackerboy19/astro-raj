import Link from "next/link";

export default function AnnouncementBar({ text, href }: { text: string; href?: string }) {
  if (!text) return null;
  const inner = <span className="truncate">{text}</span>;
  return (
    <div className="relative z-[60] bg-gradient-to-r from-gold-deep via-gold to-gold-deep px-4 py-2 text-center text-xs font-semibold text-midnight">
      {href ? <Link href={href} className="underline-offset-2 hover:underline">{inner}</Link> : inner}
    </div>
  );
}
