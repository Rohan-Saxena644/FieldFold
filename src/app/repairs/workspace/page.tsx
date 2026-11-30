import type { Metadata } from "next";
import { RepairWorkspace } from "@/components/repair/workspace";
export const metadata: Metadata = { title: "Repair workspace" };
export default function Page() {
  return <RepairWorkspace />;
}
