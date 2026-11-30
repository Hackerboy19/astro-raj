import type { Metadata } from "next";
import LegalPage, { legalMeta } from "@/components/ui/LegalPage";

export const generateMetadata = (): Metadata => legalMeta("/refund-policy");
export default function Page() { return <LegalPage path="/refund-policy" />; }
