import { z } from "zod";
import type { RepairSummary } from "@/schemas/repair";

export const policySchema = z.enum(["local", "hybrid", "cloud"]);
export type InferencePolicy = z.infer<typeof policySchema>;
export type PrivacyClassification = "private" | "approved-public";
export type InferenceTask =
  | "repair-summary"
  | "image-smoke-test"
  | "repair-passport"
  | "evidence-synthesis";
export type ActualSource = "on-device" | "cloud" | "unknown";
export const errorCodeSchema = z.enum([
  "unsupported",
  "initialization-required",
  "model-unavailable",
  "initialization-failed",
  "offline",
  "configuration",
  "app-check-missing",
  "app-check-rejected",
  "cloud-unavailable",
  "quota",
  "invalid-output",
  "invalid-input",
  "privacy",
  "busy",
  "provider",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;
export interface SafeError {
  code: ErrorCode;
  message: string;
}
export const traceSchema = z
  .object({
    id: z.string().uuid(),
    startedAt: z.string().datetime(),
    task: z.enum([
      "repair-summary",
      "image-smoke-test",
      "repair-passport",
      "evidence-synthesis",
    ]),
    privacy: z.enum(["private", "approved-public"]),
    policy: policySchema,
    source: z.enum(["on-device", "cloud", "unknown"]),
    durationMs: z.number().nonnegative(),
    inferenceDurationMs: z.number().nonnegative().nullable(),
    online: z.boolean(),
    status: z.enum(["success", "error"]),
    errorCode: errorCodeSchema.optional(),
  })
  .strict();
export type ExecutionTrace = z.infer<typeof traceSchema>;
export type InferenceResult =
  | { ok: true; data: RepairSummary; trace: ExecutionTrace }
  | { ok: false; error: SafeError; trace: ExecutionTrace };
export type DeviceState =
  | "unchecked"
  | "unsupported"
  | "unavailable"
  | "downloadable"
  | "downloading"
  | "available"
  | "ready"
  | "failed";
export interface ModelCapability {
  state: DeviceState;
  modality: "text" | "image";
  message: string;
  progress?: number;
}
