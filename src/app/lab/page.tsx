import type { Metadata } from "next";
import { InferenceLab } from "@/components/inference/lab";
export const metadata: Metadata = { title: "Inference Lab" };
export default function LabPage() {
  return <InferenceLab />;
}
