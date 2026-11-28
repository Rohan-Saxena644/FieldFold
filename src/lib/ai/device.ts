import type { ModelCapability } from "@/types/inference";

export function deviceOptions(image: boolean) {
  return {
    expectedInputs: image
      ? [
          { type: "text" as const, languages: ["en"] },
          { type: "image" as const },
        ]
      : [{ type: "text" as const, languages: ["en"] }],
    expectedOutputs: [{ type: "text" as const, languages: ["en"] }],
  };
}
// Small capability-only surface. Inference and initialization use Firebase, never this API.
type PromptAvailability = {
  availability(options: ReturnType<typeof deviceOptions>): Promise<string>;
};
export async function checkDevice(image = false): Promise<ModelCapability> {
  const modality = image ? "image" : "text";
  const provider = (
    globalThis as typeof globalThis & { LanguageModel?: PromptAvailability }
  ).LanguageModel;
  if (
    typeof window === "undefined" ||
    !window.isSecureContext ||
    !provider?.availability
  ) {
    return {
      state: "unsupported",
      modality,
      message:
        "Prompt API unavailable. Use supported desktop Chrome on localhost or HTTPS. Manual notes remain available.",
    };
  }
  try {
    const availability = await provider.availability(deviceOptions(image));
    switch (availability) {
      case "available":
        return {
          state: "available",
          modality,
          message:
            "Model is available. Initialize this session before a local request.",
        };
      case "downloadable":
        return {
          state: "downloadable",
          modality,
          message:
            "Model can be downloaded. Initialize only when you are ready for a potentially large download.",
        };
      case "downloading":
        return {
          state: "downloading",
          modality,
          message: "Chrome reports a model download in progress.",
        };
      default:
        return {
          state: "unavailable",
          modality,
          message:
            "Model or modality is unavailable. Check Chrome hardware requirements and configuration.",
        };
    }
  } catch {
    return {
      state: "failed",
      modality,
      message:
        "Readiness check failed. Verify Chrome configuration and try again.",
    };
  }
}
