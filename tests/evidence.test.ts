import { describe, expect, it } from "vitest";
import {
  evidenceById,
  evidenceManifest,
  retrieveEvidence,
} from "@/lib/evidence/catalog";
import {
  approvedSynthesisPayload,
  buildSynthesisPayload,
  serializeSynthesisPayload,
  validateSynthesis,
  type SynthesisInput,
} from "@/lib/evidence/synthesis";
import { samplePublicInput } from "@/lib/privacy/payload";
const input: SynthesisInput = {
  description: samplePublicInput,
  evidenceIds: ["restart_2947"],
};
const output = {
  hypotheses: [
    {
      statement: "An external control issue is possible, but not established.",
      evidenceIds: ["restart_2947"],
    },
  ],
  unknowns: ["Whether the historical case has the same cause."],
  suggestedChecks: [],
};
describe("curated public evidence and its strict cloud boundary", () => {
  it("preserves actual source values and pins attribution", () => {
    expect(evidenceById("restart_2947")?.source.problem).toBe(
      "Some keys not working.",
    );
    expect(evidenceManifest.license).toBe("CC-BY-SA-4.0");
    expect(evidenceManifest.sourceUrl).toContain(evidenceManifest.commit);
    expect(evidenceManifest.sha256).toHaveLength(64);
    expect(evidenceById("invented-record")).toBeUndefined();
  });
  it("ranks deterministically with reasons, and does not invent matches for unknown categories", () => {
    const query = {
      ...samplePublicInput,
      reportedSymptom: "intermittent operation",
    };
    const matches = retrieveEvidence(query);
    expect(matches[0]?.record.source.id).toBe("restart_9379");
    expect(matches[0]?.score).toBe(15);
    expect(matches[0]?.reasons).toContain("Same curated symptom tag");
    expect(retrieveEvidence(query)).toEqual(matches);
    expect(retrieveEvidence({ ...query, deviceCategory: "unknown" })).toEqual(
      [],
    );
    expect(retrieveEvidence({ ...query, deviceCategory: "other" })).toEqual([]);
    expect(
      matches.every((m) => m.record.source.product_category === "PC accessory"),
    ).toBe(true);
  });
  it("does not allow callers to mutate bundled evidence", () => {
    const r = evidenceById("restart_2947")!;
    r.source.problem = "malicious";
    const matches = retrieveEvidence(samplePublicInput);
    matches[0]!.record.source.problem = "malicious";
    expect(JSON.stringify(retrieveEvidence(samplePublicInput))).not.toContain(
      "malicious",
    );
  });
  it("submits exactly the reviewed, reconstructed allowlist", () => {
    const preview = serializeSynthesisPayload(input);
    expect(
      JSON.stringify(approvedSynthesisPayload(input, preview), null, 2),
    ).toBe(preview);
    expect(preview).toContain("Some keys not working.");
    expect(preview).not.toContain("privateNotes");
    expect(() => approvedSynthesisPayload(input, "")).toThrow();
    expect(() =>
      approvedSynthesisPayload(
        {
          ...input,
          description: { ...samplePublicInput, reportedSymptom: "no response" },
        },
        preview,
      ),
    ).toThrow();
    expect(() =>
      approvedSynthesisPayload(
        { ...input, evidenceIds: ["restart_9379"] },
        preview,
      ),
    ).toThrow();
  });
  it.each([
    { ...input, notes: "private free text" },
    {
      ...input,
      description: { ...samplePublicInput, privateNotes: "private free text" },
    },
    {
      ...input,
      description: {
        ...samplePublicInput,
        reportedSymptom: "serial private free text",
      },
    },
    { ...input, evidenceIds: ["restart_65"] },
    { ...input, evidenceIds: ["made-up"] },
    { ...input, evidenceIds: [] },
    { ...input, evidenceIds: ["restart_2947", "restart_2947"] },
    {
      ...input,
      evidence: [{ id: "restart_2947", problem: "private replacement" }],
    },
  ])(
    "rejects extra/private fields and unselected evidence before building a request",
    (invalid) => {
      expect(() => buildSynthesisPayload(invalid)).toThrow();
    },
  );
  it("rejects invented citations, unrelated hypotheses and unsafe check text", () => {
    expect(validateSynthesis(output, input)).toEqual(output);
    expect(() =>
      validateSynthesis(
        {
          ...output,
          hypotheses: [
            { ...output.hypotheses[0], evidenceIds: ["restart_9379"] },
          ],
        },
        input,
      ),
    ).toThrow();
    expect(() =>
      validateSynthesis(
        {
          ...output,
          hypotheses: [
            {
              ...output.hypotheses[0],
              statement: "A connection issue is possible, but not established.",
            },
          ],
        },
        input,
      ),
    ).toThrow();
    expect(() =>
      validateSynthesis(
        { ...output, suggestedChecks: ["Open the power supply."] },
        input,
      ),
    ).toThrow();
    expect(() =>
      validateSynthesis(
        { ...output, instructions: "Untrusted instructions" },
        input,
      ),
    ).toThrow();
  });
});
