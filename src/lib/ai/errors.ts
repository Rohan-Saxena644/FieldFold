import type { ErrorCode, SafeError } from "@/types/inference";

const messages: Record<ErrorCode, string> = {
  unsupported:
    "On-device AI is not exposed by this browser. Use supported desktop Chrome, or continue manually.",
  "initialization-required":
    "Check readiness and initialize this device model before local inference.",
  "model-unavailable":
    "This model or input modality is unavailable on this device. Use manual notes; private input will not be sent to the cloud.",
  "initialization-failed":
    "Device initialization failed. Check Chrome model requirements, then deliberately retry.",
  offline:
    "Cloud inference needs a network connection. Reconnect or select local only with a ready model.",
  configuration:
    "Firebase or the cloud model is not configured. Follow Settings & privacy setup instructions.",
  "app-check-missing":
    "App Check requires a reCAPTCHA Enterprise site key. Add it locally and restart the app.",
  "app-check-rejected":
    "App Check attestation was rejected. Verify the registered site/domain or local debug token; keep enforcement enabled.",
  "cloud-unavailable":
    "The cloud service or configured model is unavailable. Check Firebase AI Logic and retry when available.",
  quota:
    "The provider reports a quota or rate limit. Wait and check Firebase quotas before retrying.",
  "invalid-output":
    "The model response did not match the repair schema. No result was accepted. You can retry or record observations manually.",
  "invalid-input":
    "Check the input. Use at most 2,000 characters and a valid JPEG or PNG up to 5 MB.",
  privacy:
    "Cloud execution requires a fresh approval of the exact allowlisted request. Private notes and images are local only.",
  busy: "An operation is already running. Wait for it to finish before retrying.",
  provider:
    "The provider request failed. Check setup and readiness, then retry deliberately. No automatic retry was started.",
};
export class InferenceError extends Error {
  constructor(public readonly code: ErrorCode) {
    super(messages[code]);
  }
}
export function safeError(error: unknown): SafeError {
  if (error instanceof InferenceError)
    return { code: error.code, message: error.message };
  // Only inspect structured codes/status. Never surface provider text, which may echo input.
  const e = error as {
    code?: unknown;
    status?: unknown;
    customErrorData?: { status?: unknown };
    name?: unknown;
  } | null;
  const code = typeof e?.code === "string" ? e.code : "";
  const status = e?.status ?? e?.customErrorData?.status;
  let classified: ErrorCode = "provider";
  if (code.startsWith("appCheck/") || code.startsWith("app-check/"))
    classified = "app-check-rejected";
  else if (status === 429 || /quota|resource-exhausted|throttled/.test(code))
    classified = "quota";
  else if (status === 401 || status === 403) classified = "app-check-rejected";
  else if (status === 404 || status === 503) classified = "cloud-unavailable";
  else if (
    /api-not-enabled|unsupported/.test(code) ||
    e?.name === "NotSupportedError"
  )
    classified = "model-unavailable";
  else if (/invalid-api-key|project-not-found/.test(code))
    classified = "configuration";
  else if (/network/.test(code)) classified = "cloud-unavailable";
  return { code: classified, message: messages[classified] };
}
