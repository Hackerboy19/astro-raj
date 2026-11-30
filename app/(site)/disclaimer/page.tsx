import type { Metadata } from "next";
import LegalPage, { legalMeta } from "@/components/ui/LegalPage";

export const generateMetadata = (): Metadata => legalMeta("/disclaimer");
export default function Page() { return <LegalPage path="/disclaimer" />; }
