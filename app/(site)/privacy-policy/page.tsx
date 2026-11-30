import type { Metadata } from "next";
import LegalPage, { legalMeta } from "@/components/ui/LegalPage";

export const generateMetadata = (): Metadata => legalMeta("/privacy-policy");
export default function Page() { return <LegalPage path="/privacy-policy" />; }
