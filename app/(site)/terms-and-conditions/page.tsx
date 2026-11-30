import type { Metadata } from "next";
import LegalPage, { legalMeta } from "@/components/ui/LegalPage";

export const generateMetadata = (): Metadata => legalMeta("/terms-and-conditions");
export default function Page() { return <LegalPage path="/terms-and-conditions" />; }
