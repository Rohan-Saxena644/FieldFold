import { z } from "zod";
import records from "@/data/ora/records.json";
import manifest from "@/data/ora/manifest.json";
import { symptomOptions, publicInputSchema } from "@/lib/privacy/payload";

export const evidenceRecordSchema = z
  .object({
    sourceRow: z.number().int().positive(),
    category: z.enum(["keyboard", "mouse", "headphones"]),
    symptoms: z.array(z.enum(symptomOptions)),
    source: z
      .object({
        id: z.string().regex(/^restart_[0-9]+$/),
        data_provider: z.literal("The Restart Project"),
        product_category: z.enum(["PC accessory", "Headphones"]),
        product_category_id: z.enum(["22", "11"]),
        partner_product_category: z.string().max(100),
        repair_status: z.enum([
          "Fixed",
          "Repairable",
          "End of life",
          "Unknown",
        ]),
        problem: z.string().min(1).max(240),
      })
      .strict(),
  })
  .strict();
const catalog = z.array(evidenceRecordSchema).parse(records);
if (new Set(catalog.map((r) => r.source.id)).size !== catalog.length)
  throw new Error("Duplicate evidence identifiers");
export const evidenceManifest = Object.freeze(manifest);
export type EvidenceRecord = z.infer<typeof evidenceRecordSchema>;
export function evidenceById(id: string): EvidenceRecord | undefined {
  // Return a copy: callers cannot change the trusted bundled source.
  const record = catalog.find((r) => r.source.id === id);
  return record ? structuredClone(record) : undefined;
}
export function retrieveEvidence(input: unknown) {
  const query = publicInputSchema.parse(input);
  return catalog
    .filter((r) => r.category === query.deviceCategory)
    .map((r) => {
      const symptomMatch = r.symptoms.includes(query.reportedSymptom);
      return {
        record: structuredClone(r),
        score: 10 + (symptomMatch ? 5 : 0),
        reasons: symptomMatch
          ? ["Same device category", "Same curated symptom tag"]
          : ["Same device category only"],
      };
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.record.source.id.localeCompare(b.record.source.id, "en"),
    )
    .slice(0, 5);
}
