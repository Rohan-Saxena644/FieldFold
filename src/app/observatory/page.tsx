import type { Metadata } from "next";
import { Observatory } from "@/components/privacy/observatory";
export const metadata: Metadata = { title: "Privacy observatory" };
export default function ObservatoryPage() {
  return <Observatory />;
}
