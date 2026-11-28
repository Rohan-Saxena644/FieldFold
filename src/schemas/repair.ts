import { z } from "zod";

// A bounded vocabulary keeps executable-sounding repair advice out of checklists.
export const inspectionChecks = [
  "Record whether the symptom is intermittent or constant.",
  "Record which external controls are affected.",
  "With the device disconnected, visually inspect its exterior without opening it.",
  "Record any externally visible damage without touching damaged areas.",
  "Find the manufacturer documentation for the device category.",
  "Stop and consult a qualified technician if there is heat, swelling, leakage, or exposed wiring.",
] as const;
export const deviceCategories = [
  "keyboard",
  "mouse",
  "headphones",
  "other",
  "unknown",
] as const;
const entries = z.array(z.string().min(1).max(500)).max(10);
export const repairSummarySchema = z
  .object({
    deviceCategory: z.enum(deviceCategories),
    reportedSymptoms: entries,
    observations: entries,
    unknownInformation: entries,
    suggestedChecks: z.array(z.enum(inspectionChecks)).max(6),
  })
  .strict();
export type RepairSummary = z.infer<typeof repairSummarySchema>;
