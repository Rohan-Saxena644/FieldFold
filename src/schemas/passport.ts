import { z } from "zod";
import {
  deviceCategories,
  inspectionChecks,
  repairSummarySchema,
} from "./repair";

export const outcomeLabels = {
  active: "In progress",
  repaired: "Repaired",
  partial: "Partly repaired",
  unrepaired: "Not repaired",
  recycled: "Retired / recycled",
} as const;
export const detailSchema = z
  .object({
    title: z.string().trim().min(1, "Give this repair a short name.").max(120),
    category: z.enum(deviceCategories),
    manufacturer: z.string().max(120),
    model: z.string().max(120),
    symptoms: z.string().max(4000),
    privateNotes: z.string().max(8000),
    unknowns: z.string().max(4000),
  })
  .strict();
export type RepairDetails = z.infer<typeof detailSchema>;
export const emptyDetails: RepairDetails = {
  title: "",
  category: "unknown",
  manufacturer: "",
  model: "",
  symptoms: "",
  privateNotes: "",
  unknowns: "",
};
export const captureSchema = detailSchema.extend({
  title: z.string().max(120),
});
export type CaptureFields = z.infer<typeof captureSchema>;
export const captureDraftSchema = z
  .object({
    id: z.literal("capture"),
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().datetime(),
    fields: captureSchema,
  })
  .strict();
export type CaptureDraft = z.infer<typeof captureDraftSchema>;
export const observationSchema = z
  .object({
    id: z.string().uuid(),
    text: z.string().trim().min(1).max(2000),
    kind: z.enum(["reported", "observed", "hypothesis"]),
    origin: z.enum(["manual", "ai"]),
    reviewed: z.boolean(),
    at: z.string().datetime(),
  })
  .strict();
export type Observation = z.infer<typeof observationSchema>;
export const timelineKinds = [
  "created",
  "details",
  "observation",
  "check",
  "attempt",
  "outcome",
  "photo",
  "ai",
] as const;
export const passportSchema = z
  .object({
    schemaVersion: z.literal(1),
    id: z.string().uuid(),
    revision: z.number().int().positive(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    details: detailSchema,
    observations: z.array(observationSchema).max(300),
    checks: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            text: z.enum(inspectionChecks),
            done: z.boolean(),
          })
          .strict(),
      )
      .max(6),
    attempts: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            at: z.string().datetime(),
            action: z.string().trim().min(1).max(2000),
            result: z.string().trim().min(1).max(2000),
          })
          .strict(),
      )
      .max(200),
    outcome: z.enum([
      "active",
      "repaired",
      "partial",
      "unrepaired",
      "recycled",
    ]),
    outcomeNotes: z.string().max(2000),
    timeline: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            at: z.string().datetime(),
            kind: z.enum(timelineKinds),
            detail: z.string().max(180),
          })
          .strict(),
      )
      .max(2000),
    suggestion: z
      .object({
        summary: repairSummarySchema,
        source: z.enum(["on-device", "unknown"]),
        durationMs: z.number().nonnegative(),
        at: z.string().datetime(),
      })
      .strict()
      .nullable(),
  })
  .strict();
export type Passport = z.infer<typeof passportSchema>;
export const localPhotoSchema = z
  .object({
    mimeType: z.literal("image/jpeg"),
    data: z
      .string()
      .min(1)
      .max(3_000_000)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
    width: z.number().int().min(1).max(1280),
    height: z.number().int().min(1).max(1280),
  })
  .strict();
export type StoredPhoto = {
  repairId: string;
  original: Blob;
  prepared: z.infer<typeof localPhotoSchema>;
};
export function repairCode(id: string) {
  return `FF-${id.slice(0, 8).toUpperCase()}`;
}
