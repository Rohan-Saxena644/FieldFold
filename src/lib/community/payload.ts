import { z } from "zod";
import { publicInputSchema } from "@/lib/privacy/payload";
export const contributionOutcomes = [
  "repaired",
  "partial",
  "unrepaired",
  "recycled",
] as const;
export const contributionSchema = publicInputSchema
  .extend({
    schemaVersion: z.literal(1),
    outcome: z.enum(contributionOutcomes),
    license: z.literal("CC0-1.0"),
  })
  .strict();
export type Contribution = z.infer<typeof contributionSchema>;
export const contributionRequestSchema = z
  .object({
    // Independent random receipt ID, never a repair passport ID.
    documentId: z.string().uuid(),
    data: contributionSchema,
  })
  .strict();
export type ContributionRequest = z.infer<typeof contributionRequestSchema>;
export function serializeContribution(request: unknown) {
  const r = contributionRequestSchema.parse(request);
  return JSON.stringify(
    {
      path: `communityContributions/${r.documentId}`,
      data: {
        schemaVersion: r.data.schemaVersion,
        deviceCategory: r.data.deviceCategory,
        reportedSymptom: r.data.reportedSymptom,
        externalObservation: r.data.externalObservation,
        outcome: r.data.outcome,
        license: r.data.license,
      },
    },
    null,
    2,
  );
}
