import type { Metadata } from "next";
import { RepairLibrary } from "@/components/repair/library";
export const metadata: Metadata = { title: "Repair library" };
export default function Page() {
  return <RepairLibrary />;
}
