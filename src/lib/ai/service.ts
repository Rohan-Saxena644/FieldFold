import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
  Schema,
  type GenerativeModel,
  type GenerateContentRequest,
} from "firebase/ai";
import { z } from "zod";
import {
  approvedSynthesisPayload,
  hypothesisOptions,
  unknownOptions,
  synthesisInputSchema,
  validateSynthesis,
  type SynthesisInput,
  type Synthesis,
} from "@/lib/evidence/synthesis";
import { firebaseAI, verifyAppCheck } from "@/lib/firebase/client";
import { setupStatus } from "@/lib/firebase/config";
import {
  approvedCloudPayload,
  repairInstruction,
  type PublicInput,
} from "@/lib/privacy/payload";
import {
  deviceCategories,
  inspectionChecks,
  repairSummarySchema,
} from "@/schemas/repair";
import { checkDevice, deviceOptions } from "./device";
import { InferenceError, safeError } from "./errors";
import type { LocalImage } from "./image";
import type {
  ActualSource,
  ExecutionTrace,
  InferencePolicy,
  InferenceResult,
  ModelCapability,
} from "@/types/inference";

export type InferenceRequest =
  | {
      policy: "local";
      privacy: "private";
      text: string;
      image?: LocalImage;
      task?: "repair-passport";
    }
  | {
      policy: "hybrid" | "cloud";
      privacy: "approved-public";
      input: PublicInput;
      approval: string;
    };
const modes = {
  local: InferenceMode.ONLY_ON_DEVICE,
  hybrid: InferenceMode.PREFER_ON_DEVICE,
  cloud: InferenceMode.ONLY_IN_CLOUD,
};
const outputSchema = Schema.object({
  properties: {
    deviceCategory: Schema.enumString({ enum: [...deviceCategories] }),
    reportedSymptoms: Schema.array({ items: Schema.string() }),
    observations: Schema.array({ items: Schema.string() }),
    unknownInformation: Schema.array({ items: Schema.string() }),
    suggestedChecks: Schema.array({
      items: Schema.enumString({ enum: [...inspectionChecks] }),
    }),
  },
});
const synthesisOutputSchema = Schema.object({
  properties: {
    hypotheses: Schema.array({
      maxItems: 3,
      items: Schema.object({
        properties: {
          statement: Schema.enumString({ enum: [...hypothesisOptions] }),
          evidenceIds: Schema.array({ items: Schema.string() }),
        },
      }),
    }),
    unknowns: Schema.array({
      maxItems: 5,
      items: Schema.enumString({ enum: [...unknownOptions] }),
    }),
    suggestedChecks: Schema.array({
      maxItems: 6,
      items: Schema.enumString({ enum: [...inspectionChecks] }),
    }),
  },
});
export type SynthesisResult =
  | { ok: true; data: Synthesis; trace: ExecutionTrace }
  | { ok: false; error: ReturnType<typeof safeError>; trace: ExecutionTrace };
const localInputSchema = z
  .object({
    policy: z.literal("local"),
    privacy: z.literal("private"),
    task: z.literal("repair-passport").optional(),
    text: z.string().trim().min(1).max(2000),
    image: z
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
      .strict()
      .optional(),
  })
  .strict();

export function actualSource(value: unknown): ActualSource {
  if (value === InferenceSource.ON_DEVICE) return "on-device";
  if (value === InferenceSource.IN_CLOUD) return "cloud";
  return "unknown";
}

class InferenceService {
  private models = new Map<string, GenerativeModel>();
  private initialized = new Set<string>();
  private busy = false;
  private model(policy: InferencePolicy, image: boolean, synthesis = false) {
    const key = synthesis ? "cloud:synthesis" : `${policy}:${image}`;
    if (!this.models.has(key)) {
      this.models.set(
        key,
        getGenerativeModel(firebaseAI(policy !== "local"), {
          mode: modes[policy],
          inCloudParams: {
            model: setupStatus().model!,
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: synthesis ? synthesisOutputSchema : outputSchema,
              maxOutputTokens: 1200,
            },
          },
          onDeviceParams: {
            createOptions: deviceOptions(image),
            promptOptions: { responseConstraint: outputSchema },
          },
        }),
      );
    }
    return this.models.get(key)!;
  }

  async synthesize(request: {
    input: SynthesisInput;
    approval: string;
  }): Promise<SynthesisResult> {
    const start = performance.now();
    const trace: ExecutionTrace = {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      task: "evidence-synthesis",
      privacy: "approved-public",
      policy: "cloud",
      source: "unknown",
      durationMs: 0,
      inferenceDurationMs: null,
      online: typeof navigator !== "undefined" && navigator.onLine,
      status: "error",
    };
    let ownsLock = false;
    let inferenceStart: number | undefined;
    try {
      if (this.busy) throw new InferenceError("busy");
      this.busy = true;
      ownsLock = true;
      const parsed = z
        .object({ input: synthesisInputSchema, approval: z.string() })
        .strict()
        .safeParse(request);
      if (!parsed.success) throw new InferenceError("privacy");
      const payload = approvedSynthesisPayload(
        parsed.data.input,
        parsed.data.approval,
      );
      if (!trace.online) throw new InferenceError("offline");
      const model = this.model("cloud", false, true);
      await verifyAppCheck();
      inferenceStart = performance.now();
      const result = await model.generateContent(payload);
      trace.inferenceDurationMs = Math.round(
        performance.now() - inferenceStart,
      );
      trace.source = actualSource(result.response.inferenceSource);
      let data: Synthesis;
      try {
        data = validateSynthesis(
          JSON.parse(result.response.text()),
          parsed.data.input,
        );
      } catch {
        throw new InferenceError("invalid-output");
      }
      trace.status = "success";
      trace.durationMs = Math.round(performance.now() - start);
      return { ok: true, data, trace };
    } catch (error) {
      if (inferenceStart !== undefined && trace.inferenceDurationMs === null)
        trace.inferenceDurationMs = Math.round(
          performance.now() - inferenceStart,
        );
      const safe = safeError(error);
      trace.errorCode = safe.code;
      trace.durationMs = Math.round(performance.now() - start);
      return { ok: false, error: safe, trace };
    } finally {
      if (ownsLock) this.busy = false;
    }
  }

  async initialize(
    image: boolean,
    onProgress: (progress: number) => void,
  ): Promise<ModelCapability> {
    if (this.busy) throw new InferenceError("busy");
    this.busy = true;
    const key = `local:${image}`;
    this.initialized.delete(key);
    try {
      // Called directly from a user click. No initialization in render/effect.
      const model = this.model("local", image);
      await model.initializeDeviceModel((value) =>
        onProgress(Math.max(0, Math.min(1, value))),
      );
      const capability = await checkDevice(image);
      if (capability.state !== "available")
        throw new InferenceError(
          capability.state === "unsupported"
            ? "unsupported"
            : "model-unavailable",
        );
      this.initialized.add(key);
      return {
        ...capability,
        state: "ready",
        message:
          "Firebase device initialization completed. This is readiness, not proof of successful inference.",
      };
    } catch (error) {
      this.models.delete(key);
      if (error instanceof InferenceError) throw error;
      throw new InferenceError("initialization-failed");
    } finally {
      this.busy = false;
    }
  }

  async run(request: InferenceRequest): Promise<InferenceResult> {
    const start = performance.now();
    const hasImage = "image" in request && Boolean(request.image);
    const trace: ExecutionTrace = {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      task:
        request.policy === "local" && request.task === "repair-passport"
          ? "repair-passport"
          : hasImage
            ? "image-smoke-test"
            : "repair-summary",
      privacy: request.privacy,
      policy: request.policy,
      source: "unknown",
      durationMs: 0,
      inferenceDurationMs: null,
      online: typeof navigator !== "undefined" && navigator.onLine,
      status: "error",
    };
    let ownsLock = false;
    let inferenceStart: number | undefined;
    try {
      if (this.busy) throw new InferenceError("busy");
      this.busy = true;
      ownsLock = true;
      let payload: GenerateContentRequest;
      if (request.policy === "local") {
        const parsed = localInputSchema.safeParse(request);
        if (!parsed.success) throw new InferenceError("invalid-input");
        const capability = await checkDevice(hasImage);
        if (capability.state === "unsupported")
          throw new InferenceError("unsupported");
        if (capability.state === "unavailable" || capability.state === "failed")
          throw new InferenceError("model-unavailable");
        if (
          !this.initialized.has(`local:${hasImage}`) ||
          capability.state !== "available"
        )
          throw new InferenceError("initialization-required");
        payload = {
          contents: [
            {
              role: "user",
              parts: [
                { type: "text", text: repairInstruction },
                { type: "text", text: parsed.data.text },
                ...(parsed.data.image
                  ? [
                      {
                        type: "inlineData" as const,
                        inlineData: {
                          mimeType: parsed.data.image.mimeType,
                          data: parsed.data.image.data,
                        },
                      },
                    ]
                  : []),
              ],
            },
          ],
        };
      } else {
        // Reject even runtime callers that bypass the discriminated TypeScript union.
        if (
          request.privacy !== "approved-public" ||
          !["hybrid", "cloud"].includes(request.policy) ||
          Object.keys(request).some(
            (key) => !["policy", "privacy", "input", "approval"].includes(key),
          )
        )
          throw new InferenceError("privacy");
        payload = approvedCloudPayload(request.input, request.approval);
        if (request.policy === "cloud" && !trace.online)
          throw new InferenceError("offline");
      }
      const model = this.model(request.policy, hasImage);
      if (request.policy !== "local") {
        // Offline hybrid remains possible on a ready device; the SDK owns fallback.
        if (trace.online) await verifyAppCheck();
        else if ((await checkDevice(false)).state !== "available")
          throw new InferenceError("offline");
      }
      inferenceStart = performance.now();
      const result = await model.generateContent(payload);
      trace.inferenceDurationMs = Math.round(
        performance.now() - inferenceStart,
      );
      trace.source = actualSource(result.response.inferenceSource);
      let data;
      try {
        data = repairSummarySchema.parse(JSON.parse(result.response.text()));
      } catch {
        throw new InferenceError("invalid-output");
      }
      trace.status = "success";
      trace.durationMs = Math.round(performance.now() - start);
      return { ok: true, data, trace };
    } catch (error) {
      if (inferenceStart !== undefined && trace.inferenceDurationMs === null)
        trace.inferenceDurationMs = Math.round(
          performance.now() - inferenceStart,
        );
      const safe = safeError(error);
      trace.errorCode = safe.code;
      trace.durationMs = Math.round(performance.now() - start);
      return { ok: false, error: safe, trace };
    } finally {
      if (ownsLock) this.busy = false;
    }
  }
}
export const inferenceService = new InferenceService();
