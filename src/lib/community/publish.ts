import { doc, getFirestore, setDoc } from "firebase/firestore/lite";
import { firebaseCloudApp, verifyAppCheck } from "@/lib/firebase/client";
import { contributionRequestSchema, serializeContribution } from "./payload";
export function contributionsEnabled() {
  return process.env.NEXT_PUBLIC_COMMUNITY_CONTRIBUTIONS === "true";
}
export type PublishResult = { ok: boolean; message: string };
let busy = false;
export async function publishContribution(
  request: unknown,
  approval: unknown,
): Promise<PublishResult> {
  if (busy)
    return { ok: false, message: "A contribution is already being submitted." };
  busy = true;
  try {
    const parsed = contributionRequestSchema.safeParse(request);
    if (
      !parsed.success ||
      typeof approval !== "string" ||
      approval !== serializeContribution(parsed.data)
    )
      return {
        ok: false,
        message:
          "Review and approve the exact fixed-choice contribution again.",
      };
    if (!contributionsEnabled())
      return {
        ok: false,
        message: "Contributions are not enabled for this installation.",
      };
    if (typeof navigator === "undefined" || !navigator.onLine)
      return {
        ok: false,
        message:
          "Connect to submit. No contribution was queued for later upload.",
      };
    const app = firebaseCloudApp();
    await verifyAppCheck();
    // Lite has no offline write queue. Server rules permit creation only.
    const db = getFirestore(app);
    await setDoc(
      doc(db, "communityContributions", parsed.data.documentId),
      parsed.data.data,
    );
    return {
      ok: true,
      message:
        "Firestore acknowledged this contribution. This is not a verified repair or evidence of wider community activity.",
    };
  } catch {
    // A network error after a write is ambiguous. Never claim failure means no upload.
    return {
      ok: false,
      message:
        "Confirmation was not received. The contribution may have reached the server. No application retry was started. Keep the receipt ID and contact the operator before retrying. Check configuration, App Check and rules; provider details are not displayed.",
    };
  } finally {
    busy = false;
  }
}
