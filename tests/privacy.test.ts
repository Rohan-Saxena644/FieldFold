import { describe, expect, it } from "vitest";
import {
  approvedCloudPayload,
  buildCloudPayload,
  samplePublicInput,
  serializeCloudPayload,
} from "@/lib/privacy/payload";
import { safeError } from "@/lib/ai/errors";
import { repairSummarySchema } from "@/schemas/repair";

describe("cloud boundary (synthetic values, not a general PII detector)", () => {
  it.each(["serialNumber", "owner", "privateNotes", "image", "localMetadata"])(
    "rejects an extra %s field",
    (field) => {
      expect(() =>
        buildCloudPayload({
          ...samplePublicInput,
          [field]: "SERIAL-FAKE-729 / fictional-owner-123",
        }),
      ).toThrow();
    },
  );
  it.each(["deviceCategory", "reportedSymptom", "externalObservation"])(
    "rejects identifying free text in %s",
    (field) => {
      expect(() =>
        buildCloudPayload({
          ...samplePublicInput,
          [field]: "fictional-owner-123 SERIAL-FAKE-729",
        }),
      ).toThrow();
    },
  );
  it("requires exact approval and invalidates approval after an edit", () => {
    const preview = serializeCloudPayload(samplePublicInput);
    expect(() => approvedCloudPayload(samplePublicInput, undefined)).toThrow();
    expect(() => approvedCloudPayload(samplePublicInput, true)).toThrow();
    expect(() =>
      approvedCloudPayload(
        { ...samplePublicInput, deviceCategory: "mouse" },
        preview,
      ),
    ).toThrow();
    expect(
      JSON.stringify(approvedCloudPayload(samplePublicInput, preview), null, 2),
    ).toBe(preview);
  });
  it("contains only the approved public fields and fixed instructions", () => {
    const payload = buildCloudPayload(samplePublicInput);
    expect(JSON.parse(payload.contents[0]!.parts[1]!.text)).toEqual(
      samplePublicInput,
    );
    expect(JSON.stringify(payload)).not.toContain("inlineData");
  });
  it("never exposes raw provider messages in safe errors", () => {
    const error = safeError({
      code: "fetch-error",
      message: "fictional-owner-123",
      customErrorData: { status: 429 },
    });
    expect(error.code).toBe("quota");
    expect(JSON.stringify(error)).not.toContain("fictional-owner-123");
  });
});
describe("structured output", () => {
  const valid = {
    deviceCategory: "keyboard",
    reportedSymptoms: ["intermittent spacebar"],
    observations: [],
    unknownInformation: ["Cause unknown"],
    suggestedChecks: [],
  };
  it("accepts uncertainty without inventing observations", () =>
    expect(repairSummarySchema.parse(valid)).toEqual(valid));
  it("rejects unbounded repair instructions", () =>
    expect(
      repairSummarySchema.safeParse({
        ...valid,
        suggestedChecks: ["Open a live mains supply"],
      }).success,
    ).toBe(false));
  it("rejects extra and malformed output fields", () => {
    expect(
      repairSummarySchema.safeParse({ ...valid, diagnosis: "certain" }).success,
    ).toBe(false);
    expect(
      repairSummarySchema.safeParse({ ...valid, observations: "not an array" })
        .success,
    ).toBe(false);
  });
});
