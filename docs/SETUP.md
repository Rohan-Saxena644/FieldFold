# FieldFold setup and verification

## Local prerequisites

Use Node.js 22+ and npm. For a fresh checkout run `npm ci`. The manual repair workflow needs no environment values. For optional AI, copy `.env.example` to `.env.local` and fill the values below. Use `npm run dev -- --port 3001` for development; production/PWA tests use `npm run build -- --webpack` then `npm run start` on port 3000. The project-local `.npmrc` keeps npm cache writes inside this repository. Dependencies and the generated lockfile are now available. Commit `package-lock.json` with the verification changes; use `npm ci` for subsequent reproducible installs. Restart the development server after environment changes; public values are baked into production builds.

## Verification in this coding session

Lint, type checking, 97 unit tests and the Webpack production build pass. Thirteen actual Firefox checks passed in isolated test profiles, including persistence and a cold browser reopen with the origin server stopped. HTTP smoke checks passed after approved local-network access. Genuine Chrome Nano/cloud inference is still unverified. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for exact coverage.

## Firebase Console checklist

1. Create a Firebase project at https://console.firebase.google.com/ using the no-cost Spark plan. Analytics is not required. Do not enable billing or paid services just to unblock this project.
2. Project settings → General → Your apps → Web: register FieldFold. Copy the Firebase **web client configuration**, not service-account credentials or a Gemini API key.
3. AI Services → AI Logic → Get started: choose **Gemini Developer API** and complete API enablement. Firebase manages the Gemini API key; never embed that server key in this client.
4. Set these values locally in `.env.local`:

   | Variable                                    | Value                                                  |
   | ------------------------------------------- | ------------------------------------------------------ |
   | `NEXT_PUBLIC_FIREBASE_API_KEY`              | Web config `apiKey`                                    |
   | `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`          | Web config `authDomain`                                |
   | `NEXT_PUBLIC_FIREBASE_PROJECT_ID`           | Web config `projectId`                                 |
   | `NEXT_PUBLIC_FIREBASE_APP_ID`               | Web config `appId`                                     |
   | `NEXT_PUBLIC_GEMINI_MODEL`                  | Supported model ID; example `gemini-3.5-flash-lite`    |
   | `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` | Public website site key for App Check                  |
   | `NEXT_PUBLIC_APPCHECK_DEBUG`                | `true` only for local `npm run dev`; otherwise `false` |

5. Security → App Check → Apps: register the web app using **reCAPTCHA Enterprise**. Create a website key for the application’s actual domains and register the key with the same Firebase web app. Keep Firebase AI Logic enforcement enabled. Follow the provider setup linked below; if the console requires a billing change, stop and review it yourself rather than automatically upgrading.
6. Localhost: use `NEXT_PUBLIC_APPCHECK_DEBUG=true` in `.env.local`. Start the app, open the lab, choose cloud, inspect the request and approve one attempt. The Firebase SDK prints a debug token in the **local browser DevTools console**. Register it in App Check → Apps → overflow menu → Manage debug tokens. Approve a fresh attempt. Never paste the token into chat, source, screenshots or a public environment variable. The debug flag is honored only in development on localhost/loopback; production ignores it.
7. Google Cloud Console → APIs & Services → Credentials: review the Firebase **client** key’s API restrictions for the required Firebase services and HTTP referrer restrictions for your app’s origins (including localhost during development). Keep reCAPTCHA’s domain allowlist consistent. No Firebase Authentication is used, so an Authentication authorized-domain list is not required. `authDomain` is simply part of the web config.
8. Review AI Logic quota/rate limits in Console before real tests. Keep within the no-cost provider limits. No automatic retries are implemented. No cloud resources are created by this repository.

Firebase client config and the reCAPTCHA site key are public identifiers, not authorization secrets. Access is protected by App Check and service restrictions. Debug tokens, service-account private keys and the provider’s Gemini server key are secrets. Do not commit `.env.local`. There are no credentials in `.env.example`.

## Chrome setup

The environment inspection found Firefox but no `google-chrome`, `google-chrome-stable`, `chromium` or `chromium-browser` executable and no `/opt/google/chrome`. No browser was installed or changed.

1. Install the current stable desktop Google Chrome yourself from https://www.google.com/chrome/ (Linux Mint uses the Debian/Ubuntu package). Confirm the version at `chrome://settings/help`.
2. Use http://localhost:3000 or HTTPS. Chrome’s current Prompt API page lists web support from Chrome 148; Firebase’s hybrid minimum is Chrome 139 with its localhost setup. Prefer current stable and feature detection instead of relying on the old minimum.
3. Check hardware requirements against Chrome’s linked documentation. At the time reviewed: at least 22 GB free on the Chrome profile volume; supported desktop OS; either GPU with strictly more than 4 GB VRAM or CPU with at least 16 GB RAM and 4 cores; an unmetered connection for the initial model download. The inspected filesystem has about 78 GB free, but GPU/RAM eligibility was not validated.
4. In FieldFold, click **Check readiness**. This only checks availability; it does not download models. For image readiness, attach a JPEG/PNG first.
5. If the multimodal capability is absent and your Chrome version offers it, follow Firebase’s localhost guidance: enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, then relaunch. New Chrome versions may ship functionality without this flag. Do not assume absence of a flag means the API is unavailable; use the lab’s feature detection.
6. When you explicitly accept the possible model download, click **Initialize device model**. This calls Firebase `initializeDeviceModel(progressCallback)`; model availability is checked again after completion. Inspect `chrome://on-device-internals` for download/model issues. FieldFold does not download model weights through Node or a separate AI SDK.
7. Initialization proves readiness only. A successful local request with SDK-reported `ON_DEVICE` is the inference verification. Image input requires its own matching capability check and initialization.

Firefox can exercise the app shell and approved cloud requests. It cannot validate Chrome Gemini Nano. No origin-trial token is assumed for current stable web text support. Review current official guidance if an experimental image capability requires additional browser setup.

## Manual verification

The full repair/PWA checklist is in [PHASE_2_VERIFICATION.md](PHASE_2_VERIFICATION.md). The following checks apply to the separate Inference Lab; its raw test input is deliberately memory-only.

Use synthetic, non-sensitive samples until the boundary is inspected.

- Start without environment config: `/`, `/lab`, `/privacy` render; lab shows setup-required, and Firefox readiness reports unsupported without crashing.
- Edit local notes and export them. Reload: raw notes/images/results are gone; policy and sanitized traces persist. Clear local data resets the FieldFold stores. IndexedDB failures should produce an actionable warning.
- Complete Firebase/App Check setup. Check readiness and initialize **text** on supported Chrome. Run local only. Confirm validated JSON and SDK source `on-device` (not merely requested local mode).
- Inspect Chrome DevTools Network during local execution. No photo or private text may appear in network requests. Use a synthetic private marker for inspection; do not share a HAR containing credentials or real private data.
- For the image smoke test, use a valid small JPEG/PNG, check **image** readiness, initialize, and run local. Verify source and cautious observations. Oversized, mismatched MIME/signature and non-image files are rejected. Unsupported image inference must fail locally; no cloud workaround.
- Switch to cloud. Private editable text/image disappears from the request controls and is excluded from the payload. Inspect the generation request, approve, run, and confirm actual source `cloud` and a successful App Check-protected response.
- Switch to hybrid. Review and approve. With Nano ready, inspect actual source; then in a separate browser/profile without Prompt API, repeat to exercise genuine SDK cloud fallback. Never infer the source from the policy. No synthetic fallback result is acceptable.
- After setup and one successful local run, disconnect networking in an **already loaded tab** and run local again. Cloud should fail with the offline state. For offline page reloads and full repair capture, prepare the production shell and follow PHASE_2_VERIFICATION.md.
- Modify any public field or policy after checking approval: approval resets. Every attempt consumes approval. Unapproved requests cannot be run.
- Observe at least one real failure (e.g. unregistered development App Check token), then correct configuration and retry deliberately. Keep enforcement enabled. Provider messages are sanitized, not echoed into the UI or history.
- Check keyboard focus, labels, narrow layouts and reduced-motion settings manually. The isolated Firefox smoke pass covers some of these checks; Chrome and a complete accessibility audit remain separate.

## Troubleshooting

| State                                     | Action                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| Firebase configuration missing            | Fill the four web config values and model ID, restart                                 |
| App Check missing/rejected                | Register Enterprise site key/domains or local debug token; do not disable enforcement |
| Unsupported                               | Current supported desktop Chrome, localhost/HTTPS, Prompt API available               |
| Downloadable/downloading                  | Explicitly initialize; allow time; inspect Chrome internals                           |
| Initialization failed / model unavailable | Check modality, hardware, browser policy and download status; manually retry          |
| Offline cloud                             | Reconnect or use initialized local mode                                               |
| Quota                                     | Wait; review Console quotas/rate limits; do not repeatedly retry                      |
| Cloud unavailable                         | Verify configured supported model, provider enablement and connectivity               |
| Invalid structured result                 | Output rejected; deliberately retry or keep manual observations                       |
| Browser storage unavailable               | Continue in memory and export notes; check site-data permissions                      |

Generic HTTP 401/403 is classified as an attestation/access failure; the UI should not be read as proof that App Check was the sole cause. API-key restrictions can also cause access failures. Inference duration includes SDK work (and may include provider-side latency); it is not a pure model benchmark.

## Primary references reviewed

- [Firebase hybrid getting started](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
- [Inference policy, source and configuration](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options)
- [Hybrid structured output](https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output)
- [Supported cloud models](https://firebase.google.com/docs/ai-logic/models)
- [Production checklist](https://firebase.google.com/docs/ai-logic/production-checklist)
- [App Check Enterprise](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider)
- [App Check development debug provider](https://firebase.google.com/docs/app-check/web/debug-provider)
- [Chrome Prompt API and hardware requirements](https://developer.chrome.com/docs/ai/prompt-api)
- [Chrome built-in AI getting started](https://developer.chrome.com/docs/ai/get-started) — timed out twice during this session; hardware guidance was verified on the Prompt API page instead.
- [Competition rules](https://firebasehybridaihackathon.devpost.com/rules) — reviewed for context; submission audit belongs to Phase 5.

The curated Open Repair Alliance subset and ORDS field-aligned export are implemented. Source hashes, license, transformations and limitations are documented in [PHASE_3_VERIFICATION.md](PHASE_3_VERIFICATION.md).

## Phase 3 additions

Historical evidence search and the privacy observatory need no credentials. Cloud evidence comparison uses the same Firebase AI Logic model/App Check setup, always cloud-only and only after exact per-request approval. Its inputs are fixed choices and selected bundled public records; private notes and photos remain local.

Optional Firestore contributions are disabled by default in both `.env.example` and `firestore.rules`. Do not enable the UI flag alone. The operator must separately validate the complete Firestore rules and enable Firestore App Check enforcement before an authorized deployment. No authentication system or automatic public feed exists. See [PHASE_3_VERIFICATION.md](PHASE_3_VERIFICATION.md) for the exact allowlist, provenance, deployment prerequisites and honest validation limits.
