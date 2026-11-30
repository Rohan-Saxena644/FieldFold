import type { Metadata } from "next";
import { NewRepair } from "@/components/repair/capture";
export const metadata: Metadata = { title: "New repair" };
export default function Page() {
  return <NewRepair />;
}
