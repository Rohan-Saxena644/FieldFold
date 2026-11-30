import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  contributionSchema,
  serializeContribution,
} from "@/lib/community/payload";
import { samplePublicInput } from "@/lib/privacy/payload";
const mock = vi.hoisted(() => ({
  app: vi.fn(),
  verify: vi.fn(),
  write: vi.fn(),
  db: vi.fn(),
  doc: vi.fn(),
}));
vi.mock("@/lib/firebase/client", () => ({
  firebaseCloudApp: mock.app,
  verifyAppCheck: mock.verify,
}));
vi.mock("firebase/firestore/lite", () => ({
  getFirestore: mock.db,
  doc: mock.doc,
  setDoc: mock.write,
}));
const request = {
  documentId: "92bfb596-5e6b-4fdd-b78d-ff521ba82f2f",
  data: {
    ...samplePublicInput,
    schemaVersion: 1 as const,
    outcome: "repaired" as const,
    license: "CC0-1.0" as const,
  },
};
beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubEnv("NEXT_PUBLIC_COMMUNITY_CONTRIBUTIONS", "true");
  mock.verify.mockResolvedValue(undefined);
  mock.write.mockResolvedValue(undefined);
  mock.doc.mockReturnValue("synthetic-doc-ref");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
async function publish(
  r: unknown = request,
  approval: unknown = serializeContribution(request),
) {
  return (await import("@/lib/community/publish")).publishContribution(
    r,
    approval,
  );
}
describe("optional contributions with test doubles, not deployed rule validation", () => {
  it("is disabled by default and does not initialize Firebase", async () => {
    vi.stubEnv("NEXT_PUBLIC_COMMUNITY_CONTRIBUTIONS", "false");
    expect((await publish()).ok).toBe(false);
    expect(mock.app).not.toHaveBeenCalled();
  });
  it("rejects offline requests, missing approval, changed payloads and extra private fields before any network use", async () => {
    expect((await publish(request, "")).ok).toBe(false);
    expect(
      (
        await publish({
          ...request,
          data: { ...request.data, outcome: "unrepaired" },
        })
      ).ok,
    ).toBe(false);
    expect((await publish({ ...request, notes: "private" })).ok).toBe(false);
    expect(
      (
        await publish({
          ...request,
          data: { ...request.data, repairId: "private" },
        })
      ).ok,
    ).toBe(false);
    vi.stubGlobal("navigator", { onLine: false });
    expect((await publish()).ok).toBe(false);
    expect(mock.app).not.toHaveBeenCalled();
    expect(mock.write).not.toHaveBeenCalled();
  });
  it("writes only the exact approved fields and receipt after App Check", async () => {
    const result = await publish();
    expect(result.ok).toBe(true);
    expect(mock.doc.mock.calls[0]?.slice(1)).toEqual([
      "communityContributions",
      request.documentId,
    ]);
    expect(mock.write).toHaveBeenCalledExactlyOnceWith(
      "synthetic-doc-ref",
      JSON.parse(serializeContribution(request)).data,
    );
    expect(mock.verify.mock.invocationCallOrder[0]).toBeLessThan(
      mock.write.mock.invocationCallOrder[0]!,
    );
  });
  it("does not write after rejected App Check, hides provider messages and describes ambiguous writes honestly", async () => {
    mock.verify.mockRejectedValueOnce(new Error("private-token"));
    expect((await publish()).ok).toBe(false);
    expect(mock.write).not.toHaveBeenCalled();
    mock.write.mockRejectedValueOnce(new Error("private-provider-message"));
    const failed = await publish();
    expect(failed.message).toContain("may have reached");
    expect(JSON.stringify(failed)).not.toContain("private-provider");
    expect(mock.write).toHaveBeenCalledOnce();
  });
  it("rejects overlapping submissions", async () => {
    let done!: () => void;
    mock.write.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          done = resolve;
        }),
    );
    const first = publish();
    await vi.waitFor(() => expect(mock.write).toHaveBeenCalledOnce());
    expect((await publish()).ok).toBe(false);
    done();
    await first;
  });
  it("ships rules closed and keeps allowed keys aligned (static inspection only)", () => {
    const rules = readFileSync(
      new URL("../firestore.rules", import.meta.url),
      "utf8",
    );
    expect(rules).toContain("function submissionsEnabled() { return false; }");
    expect(rules).toContain("allow read, update, delete: if false;");
    const keys = rules
      .match(/hasOnly\(\[([^\]]+)\]\)/)?.[1]
      ?.match(/'([^']+)'/g)
      ?.map((s) => s.slice(1, -1));
    expect(keys?.sort()).toEqual(Object.keys(contributionSchema.shape).sort());
  });
});
