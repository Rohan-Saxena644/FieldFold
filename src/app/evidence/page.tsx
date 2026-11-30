import type { Metadata } from "next";
import { EvidenceBrowser } from "@/components/evidence/browser";
export const metadata: Metadata = { title: "Historical evidence" };
export default function EvidencePage() {
  return <EvidenceBrowser />;
}
