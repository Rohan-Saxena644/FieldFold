import { getApps, initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  getToken,
  type AppCheck,
} from "firebase/app-check";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import { clientConfig, setupStatus } from "./config";
import { InferenceError } from "@/lib/ai/errors";

type Runtime = { localAI?: AI; cloudAI?: AI; appCheck?: AppCheck };
const globalRuntime = globalThis as typeof globalThis & {
  __fieldfoldFirebase?: Runtime;
  FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean;
};

export function firebaseAI(cloudEligible: boolean): AI {
  if (typeof window === "undefined") throw new InferenceError("unsupported");
  const status = setupStatus();
  if (!status.firebase || !status.model)
    throw new InferenceError("configuration");
  const runtime = (globalRuntime.__fieldfoldFirebase ??= {});
  const key = cloudEligible ? "cloudAI" : "localAI";
  if (runtime[key]) return runtime[key];
  const app = configuredApp(cloudEligible);
  runtime[key] = getAI(app, {
    backend: new GoogleAIBackend(),
    useLimitedUseAppCheckTokens: true,
  });
  return runtime[key];
}
function configuredApp(cloudEligible: boolean) {
  if (typeof window === "undefined") throw new InferenceError("unsupported");
  const status = setupStatus();
  if (!status.firebase) throw new InferenceError("configuration");
  if (cloudEligible && !status.appCheck)
    throw new InferenceError("app-check-missing");
  const runtime = (globalRuntime.__fieldfoldFirebase ??= {});
  // AI Logic captures its App Check dependency at creation. Separate named
  // app instances allow lazy cloud attestation without affecting local work.
  const name = cloudEligible ? "fieldfold-cloud" : "fieldfold-local";
  const app =
    getApps().find((item) => item.name === name) ??
    initializeApp(clientConfig(), name);
  if (cloudEligible && !runtime.appCheck) {
    if (
      process.env.NODE_ENV === "development" &&
      process.env.NEXT_PUBLIC_APPCHECK_DEBUG === "true" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname)
    ) {
      globalRuntime.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    runtime.appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(
        process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY!,
      ),
      isTokenAutoRefreshEnabled: false,
    });
  }
  return app;
}
export function firebaseCloudApp() {
  return configuredApp(true);
}
export async function verifyAppCheck(): Promise<void> {
  const appCheck = globalRuntime.__fieldfoldFirebase?.appCheck;
  if (!appCheck) throw new InferenceError("app-check-missing");
  try {
    await getToken(appCheck);
  } catch {
    throw new InferenceError("app-check-rejected");
  }
}
