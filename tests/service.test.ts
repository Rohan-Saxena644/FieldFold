import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { InferenceMode, InferenceSource } from "firebase/ai";
import {
  samplePublicInput,
  serializeCloudPayload,
} from "@/lib/privacy/payload";
import type { InferenceRequest } from "@/lib/ai/service";
import {
  serializeSynthesisPayload,
  type SynthesisInput,
} from "@/lib/evidence/synthesis";

const mock = vi.hoisted(() => ({
  generate: vi.fn(),
  initialize: vi.fn(),
  getModel: vi.fn(),
  device: vi.fn(),
  verify: vi.fn(),
  firebase: vi.fn(),
}));
vi.mock("firebase/ai", async (original) => ({
  ...(await original<typeof import("firebase/ai")>()),
  getGenerativeModel: mock.getModel,
}));
vi.mock("@/lib/firebase/client", () => ({
  firebaseAI: mock.firebase,
  verifyAppCheck: mock.verify,
}));
vi.mock("@/lib/ai/device", async (original) => ({
  ...(await original<typeof import("@/lib/ai/device")>()),
  checkDevice: mock.device,
}));
const output = {
  deviceCategory: "keyboard",
  reportedSymptoms: ["intermittent spacebar"],
  observations: [],
  unknownInformation: ["Cause unknown"],
  suggestedChecks: [],
};
const publicRequest = (
  policy: "hybrid" | "cloud",
): Extract<InferenceRequest, { privacy: "approved-public" }> => ({
  policy,
  privacy: "approved-public",
  input: samplePublicInput,
  approval: serializeCloudPayload(samplePublicInput),
});
async function service() {
  return (await import("@/lib/ai/service")).inferenceService;
}
beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubEnv("NEXT_PUBLIC_GEMINI_MODEL", "test-model");
  mock.getModel.mockReturnValue({
    generateContent: mock.generate,
    initializeDeviceModel: mock.initialize,
  });
  mock.initialize.mockResolvedValue(undefined);
  mock.verify.mockResolvedValue(undefined);
  mock.device.mockResolvedValue({
    state: "available",
    modality: "text",
    message: "Test double",
  });
  mock.generate.mockResolvedValue({
    response: {
      inferenceSource: InferenceSource.ON_DEVICE,
      text: () => JSON.stringify(output),
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe("routing with test doubles (not genuine inference)", () => {
  const synthesisInput: SynthesisInput = {
    description: samplePublicInput,
    evidenceIds: ["restart_2947"],
  };
  const synthesisRequest = () => ({
    input: synthesisInput,
    approval: serializeSynthesisPayload(synthesisInput),
  });
  const synthesisOutput = {
    hypotheses: [
      {
        statement: "The cause remains unknown.",
        evidenceIds: ["restart_2947"],
      },
    ],
    unknowns: ["Whether the historical case has the same cause."],
    suggestedChecks: [],
  };
  it("uses ONLY_IN_CLOUD and the exact approved public evidence payload for synthesis", async () => {
    mock.generate.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.IN_CLOUD,
        text: () => JSON.stringify(synthesisOutput),
      },
    });
    const result = await (await service()).synthesize(synthesisRequest());
    expect(result.ok).toBe(true);
    expect(mock.getModel.mock.calls[0]![1].mode).toBe(
      InferenceMode.ONLY_IN_CLOUD,
    );
    expect(JSON.stringify(mock.generate.mock.calls[0]![0], null, 2)).toBe(
      synthesisRequest().approval,
    );
    expect(mock.verify).toHaveBeenCalledOnce();
    expect(result.trace.task).toBe("evidence-synthesis");
    expect(result.trace.source).toBe("cloud");
    expect(JSON.stringify(result.trace)).not.toContain("restart_2947");
  });
  it("blocks synthesis approval mismatch and extra private fields before initializing a provider", async () => {
    const instance = await service();
    expect(
      (await instance.synthesize({ ...synthesisRequest(), approval: "" })).trace
        .errorCode,
    ).toBe("privacy");
    expect(
      (
        await instance.synthesize({
          ...synthesisRequest(),
          notes: "private",
        } as Parameters<typeof instance.synthesize>[0])
      ).trace.errorCode,
    ).toBe("privacy");
    expect(mock.getModel).not.toHaveBeenCalled();
  });
  it("rejects synthesis offline and when attestation fails without invoking generation", async () => {
    const instance = await service();
    vi.stubGlobal("navigator", { onLine: false });
    expect(
      (await instance.synthesize(synthesisRequest())).trace.errorCode,
    ).toBe("offline");
    vi.stubGlobal("navigator", { onLine: true });
    mock.verify.mockRejectedValue(new Error("secret-token"));
    const failed = await instance.synthesize(synthesisRequest());
    expect(failed.ok).toBe(false);
    expect(JSON.stringify(failed)).not.toContain("secret-token");
    expect(mock.generate).not.toHaveBeenCalled();
  });
  it("rejects invented synthesis citations while retaining the actual SDK source", async () => {
    mock.generate.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.IN_CLOUD,
        text: () =>
          JSON.stringify({
            ...synthesisOutput,
            hypotheses: [
              {
                statement: "The cause remains unknown.",
                evidenceIds: ["invented"],
              },
            ],
          }),
      },
    });
    const result = await (await service()).synthesize(synthesisRequest());
    expect(result.ok).toBe(false);
    expect(result.trace.errorCode).toBe("invalid-output");
    expect(result.trace.source).toBe("cloud");
  });
  it("keeps synthesis source unknown when the SDK does not report it", async () => {
    mock.generate.mockResolvedValue({
      response: { text: () => JSON.stringify(synthesisOutput) },
    });
    expect(
      (await (await service()).synthesize(synthesisRequest())).trace.source,
    ).toBe("unknown");
  });
  it("uses ONLY_ON_DEVICE for private text and images", async () => {
    const instance = await service();
    await instance.initialize(true, () => {});
    const result = await instance.run({
      policy: "local",
      privacy: "private",
      text: "fictional-owner-123",
      image: { data: "YWJj", mimeType: "image/jpeg", width: 1, height: 1 },
    });
    expect(result.ok).toBe(true);
    expect(mock.getModel.mock.calls[0]![1].mode).toBe(
      InferenceMode.ONLY_ON_DEVICE,
    );
    expect(mock.verify).not.toHaveBeenCalled();
    expect(
      mock.generate.mock.calls[0]![0].contents[0].parts[2].inlineData.data,
    ).toBe("YWJj");
    expect(JSON.stringify(result.trace)).not.toContain("fictional-owner-123");
  });
  it("records a repair-passport task while retaining strict local privacy", async () => {
    const instance = await service();
    await instance.initialize(false, () => {});
    const result = await instance.run({
      policy: "local",
      privacy: "private",
      task: "repair-passport",
      text: "Fictional private workshop note",
    });
    expect(result.ok).toBe(true);
    expect(result.trace.task).toBe("repair-passport");
    expect(result.trace.policy).toBe("local");
    expect(JSON.stringify(result.trace)).not.toContain(
      "Fictional private workshop note",
    );
    expect(mock.verify).not.toHaveBeenCalled();
  });
  it("fails closed without local initialization, without any provider call", async () => {
    const result = await (
      await service()
    ).run({ policy: "local", privacy: "private", text: "Private notes" });
    expect(result.trace.errorCode).toBe("initialization-required");
    expect(result.trace.inferenceDurationMs).toBeNull();
    expect(mock.generate).not.toHaveBeenCalled();
  });
  it("does not create a cloud fallback when local processing fails", async () => {
    const instance = await service();
    await instance.initialize(false, () => {});
    mock.generate.mockRejectedValue(new Error("secret provider error"));
    const result = await instance.run({
      policy: "local",
      privacy: "private",
      text: "Private notes",
    });
    expect(result.ok).toBe(false);
    expect(mock.generate).toHaveBeenCalledTimes(1);
    expect(mock.getModel).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(result)).not.toContain("secret provider error");
  });
  it.each([
    ["hybrid", InferenceMode.PREFER_ON_DEVICE],
    ["cloud", InferenceMode.ONLY_IN_CLOUD],
  ] as const)(
    "uses SDK policy for %s and sends the reviewed request",
    async (policy, mode) => {
      mock.generate.mockResolvedValue({
        response: {
          inferenceSource: InferenceSource.IN_CLOUD,
          text: () => JSON.stringify(output),
        },
      });
      const result = await (await service()).run(publicRequest(policy));
      expect(result.ok).toBe(true);
      expect(mock.getModel.mock.calls[0]![1].mode).toBe(mode);
      expect(JSON.stringify(mock.generate.mock.calls[0]![0], null, 2)).toBe(
        serializeCloudPayload(samplePublicInput),
      );
      expect(result.trace.source).toBe("cloud");
      expect(result.trace.inferenceDurationMs).toBeGreaterThanOrEqual(0);
      expect(mock.verify).toHaveBeenCalledOnce();
    },
  );
  it("preserves unknown actual source", async () => {
    mock.generate.mockResolvedValue({
      response: { text: () => JSON.stringify(output) },
    });
    const result = await (await service()).run(publicRequest("cloud"));
    expect(result.trace.source).toBe("unknown");
  });
  it("rejects malformed output while preserving the reported source", async () => {
    mock.generate.mockResolvedValue({
      response: {
        inferenceSource: InferenceSource.IN_CLOUD,
        text: () => "not JSON fictional-owner-123",
      },
    });
    const result = await (await service()).run(publicRequest("cloud"));
    expect(result.trace.errorCode).toBe("invalid-output");
    expect(result.trace.source).toBe("cloud");
    expect(JSON.stringify(result)).not.toContain("fictional-owner-123");
  });
  it("rejects private data attached to a cloud-eligible request", async () => {
    const instance = await service();
    const result = await instance.run({
      ...publicRequest("hybrid"),
      image: { data: "secret" },
    } as unknown as InferenceRequest);
    expect(result.trace.errorCode).toBe("privacy");
    expect(mock.getModel).not.toHaveBeenCalled();
  });
  it("rejects missing approval before provider initialization", async () => {
    const result = await (
      await service()
    ).run({ ...publicRequest("cloud"), approval: "" });
    expect(result.trace.errorCode).toBe("privacy");
    expect(mock.getModel).not.toHaveBeenCalled();
  });
  it("rejects cloud while offline but allows initialized private local work", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const instance = await service();
    expect((await instance.run(publicRequest("cloud"))).trace.errorCode).toBe(
      "offline",
    );
    await instance.initialize(false, () => {});
    expect(
      (
        await instance.run({
          policy: "local",
          privacy: "private",
          text: "Private notes",
        })
      ).ok,
    ).toBe(true);
    expect(mock.verify).not.toHaveBeenCalled();
  });
  it("rejects overlapping requests without a duplicate provider call", async () => {
    let release!: (value: unknown) => void;
    mock.generate.mockImplementation(
      () =>
        new Promise((resolve) => {
          release = resolve;
        }),
    );
    const instance = await service();
    const first = instance.run(publicRequest("cloud"));
    await vi.waitFor(() => expect(mock.generate).toHaveBeenCalledOnce());
    expect((await instance.run(publicRequest("cloud"))).trace.errorCode).toBe(
      "busy",
    );
    release({ response: { text: () => JSON.stringify(output) } });
    await first;
    expect(mock.generate).toHaveBeenCalledOnce();
  });
});
