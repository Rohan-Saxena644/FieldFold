# FieldFold project status

Updated: 2026-11-28. **Phase 1 implemented; automated checks and Webpack production build pass. Browser startup, browser interaction and genuine provider runtime verification remain pending outside the restricted session.** No later phase is authorized. Do not start Phase 2 automatically.

## Product and roadmap

FieldFold — “Give broken things a second life.” Private repair intelligence for small consumer electronics, community repair cafés and volunteers. Private by default; intelligent offline; more knowledgeable when connected. Target: a polished Web/Chrome entry for Google's #BuildHybridAI 2026.

1. **Phase 1, current:** foundation, genuine Firebase hybrid integration, Inference Lab, privacy boundary, minimal local persistence, setup and validation. Implementation and automated verification are complete; remaining manual runtime checks are listed below.
2. **Phase 2, requires explicit authorization:** New Repair, local multimodal capture, editable repair passports, observations, attempt timeline, archive, durable local photographs/notes, JSON/human-readable export, PWA/offline shell and recovery. Useful without AI.
3. **Phase 3:** inspect real Open Repair Alliance schema/license; curate a small attributed subset with genuine identifiers/provenance; deterministic retrieval; evidence-backed cloud suggestions; full Privacy Inspector/Observatory; optional anonymized publication to Firestore with restrictive rules; ORDS-aligned export. Never fabricate citations or claim unvalidated standard compliance.
4. **Phase 4:** responsive/accessibility polish, timeline/inference presentation, recovery/offline testing, security and measured hybrid evaluations; focused browser workflows.
5. **Phase 5:** authorized deployment, HTTPS/App Check/domain configuration/cost controls; professional repository; genuine subtitled demo under three minutes; Devpost materials and fresh official rules audit. No billable resources without permission.

## Completed source work

- Next.js App Router/React/strict TypeScript scaffold; Tailwind v4; ESLint flat config; Prettier/EditorConfig; Vitest config; Apache 2.0 license; ignored local env/cache and documented public config.
- Original folded-F mark, forest/ivory workshop identity, responsive navigation, overview, Inference Lab and Settings & privacy. No links pretending later features exist.
- Central typed Firebase AI Logic service with strict-local, local-preferred hybrid and strict-cloud policies; SDK model calls; user-triggered initialization; modality-aware readiness; progress callback; structured JSON constraints and Zod validation.
- Separate private/cloud Firebase app singletons. Cloud App Check uses reCAPTCHA Enterprise, initialized **before** cloud `getAI`, limited-use AI tokens, explicit attestation preflight, development-only localhost debug flag. Local-only requests do not initialize reCAPTCHA.
- Public input is exactly three enum fields. Private free text/images cannot enter cloud construction. Strict validation, deterministic request construction, exact `generateContent` argument preview and per-attempt approval. Edits/policy changes invalidate approval. UI consumes approval even on failure.
- JPEG/PNG upload signature/type/5 MB limits; local canvas resizing (1280px max), re-encoding, 40 MP decoded-dimension rejection and encoded-size guard. No upload endpoint. Image data enters only ONLY_ON_DEVICE.
- Preliminary output: device category, reported symptoms, observations, unknown information and suggested checks. Checklist values are bounded non-hazardous observations; no unconstrained model-generated repair instructions.
- SDK-reported source or unknown; measured SDK-call and total durations; safe errors; overlapping-operation guard; no application automatic retries. Provider error text is never logged/displayed/persisted.
- Dexie storage for policy and 30 sanitized traces; clear-data action. No raw prompts, images or results persisted. Local manual draft export works in the intended UI without AI; draft is deliberately memory-only in Phase 1.
- Six targeted unit-test files covering privacy, routing/telemetry, App Check ordering/config errors, browser capability states, image prevalidation and storage. Tests use Firebase doubles and fake IndexedDB; they are not genuine inference.

## File map

| Files                                                         | Responsibility                                                                              |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `src/app/{page,layout}.tsx`, `globals.css`, `icon.svg`        | Overview, document shell, responsive visual system and original mark                        |
| `src/app/lab/page.tsx`, `src/components/inference/lab.tsx`    | Live lab controls, local/manual draft, payload review, results and traces                   |
| `src/app/privacy/page.tsx`, `src/components/layout/shell.tsx` | Setup/privacy information, navigation and network indicator                                 |
| `src/lib/firebase/{config,client}.ts`                         | Environment, browser guard, named singletons, App Check                                     |
| `src/lib/ai/{service,device,image,errors}.ts`                 | Three policies, readiness, image handling, safe error taxonomy                              |
| `src/lib/privacy/payload.ts`                                  | Strict public allowlist, request construction and approval validation                       |
| `src/schemas/repair.ts`, `src/types/inference.ts`             | Runtime schemas and typed result/trace contracts                                            |
| `src/lib/storage/db.ts`                                       | Minimal IndexedDB preferences and metadata                                                  |
| `tests/*.test.ts`, `vitest.config.mts`                        | Targeted automated validation with test doubles                                             |
| `README.md`, `docs/SETUP.md`, `AGENTS.md`                     | Start commands, precise Firebase/Chrome setup, manual verification and enduring constraints |

## Decisions and practical limits

- No second AI SDK, backend, auth, Firestore, dataset, service worker, analytics or paid infrastructure. No unnecessary UI framework/animation dependency. CSS transitions respect reduced motion; system sans/monospace avoid external font downloads.
- A public-field allowlist is stronger than a free-text “this is safe” checkbox. Synthetic identifier tests validate this particular construction pathway, not universal sensitive-data detection.
- The preview is the exact `generateContent` argument. The Firebase SDK additionally supplies fixed model/schema settings and protocol/authentication metadata. This is not a raw HTTP request capture. App Check and cloud calls expose ordinary network metadata to Google.
- Named Firebase instances share the same project config but isolate local-only initialization from cloud attestation. Firebase source inspection showed App Check is captured when AI Logic is constructed; initialization order matters.
- Model availability is checked using Chrome's Prompt API; all inference and model initialization use `firebase/ai`. No readiness check triggers a download. SDK initialization is exposed only through an explicit user action.
- Source is mapped from `response.inferenceSource`, never from requested mode. Unknown remains unknown. Failure traces retain the reported source when parsing fails after a response.
- Offline inference is intended for an already loaded tab with a prepared model. Offline reload/installability and durable repair drafts belong to Phase 2. Browser storage is not claimed to be encrypted or protected against same-origin script access.
- Cloud model is configurable (`NEXT_PUBLIC_GEMINI_MODEL`); example is `gemini-3.5-flash-lite`, listed by the official supported-model page when reviewed. Do not use deprecated Gemini 2.5 defaults.
- Installed and verified: Next 16.4.6, React/React DOM 19.3.1, Firebase 13.4.0, TypeScript 5.9.3, Tailwind 4.3.5, Vitest 4.1.12. The user generated package-lock.json with npm; dependency specifications match the manifest. Lucide is pinned to the installed 1.83.0 instead of floating latest.
- Official Firebase guides and upstream SDK source were inspected for `getAI`, `getGenerativeModel`, `GoogleAIBackend`, inference modes, `initializeDeviceModel(callback)`, `generateContent`, schemas and source reporting. Installed `@firebase/ai/dist/ai-public.d.ts` and `dist/esm/index.esm.js` now confirm these APIs, source enum values, App Check capture order and the default cloud model. Firebase 13.4 requires explicit `type: "text"` / `type: "inlineData"` request-part discriminators; local and public construction were corrected. Firebase strips these SDK discriminators for wire transmission.

## Actual environment and verification

Initial repository: empty, main branch with no commits. Linux Mint context; Node **26.13.1**, npm **11.20.0**. Approximately **78 GB free** on the project/profile filesystem. Firefox exists. Chrome/Chromium executable and `/opt/google/chrome` were not found. No system/browser changes or model downloads were performed. No `.env.local` exists; no Firebase credentials supplied. The user installed dependencies and created commit `91b1826` (`feat: establish FieldFold Phase 1 foundation and inference lab`).

| Check                                 | Actual result                                                                                                                                                            |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dependency installation               | Completed by user in normal terminal; genuine npm lockfile retained                                                                                                      |
| Installed SDK inspection              | Passed: required runtime exports, hybrid options, schema, initialization callback, response source, App Check order inspected                                            |
| `npm run lint`                        | Passed, no warnings after fixing PostCSS default export                                                                                                                  |
| `npm run typecheck`                   | Passed after adding required Firebase request-part discriminators                                                                                                        |
| `npm test`                            | Passed: **43 tests across 6 files**; Firebase doubles and fake IndexedDB, not provider inference                                                                         |
| `npm run build`                       | Default Turbopack blocked by sandbox: CSS worker cannot bind a port (`EPERM`)                                                                                            |
| `npm run build -- --webpack`          | Passed: production compilation, TypeScript validation and static generation for `/`, `/lab`, `/privacy`, not-found and icon                                              |
| `npm run format:check`                | Passed after formatting the source and documentation                                                                                                                     |
| Prerendered page smoke                | Passed: overview/lab/privacy HTML contains expected content; unconfigured lab shows setup-required, local-only default and empty trace                                   |
| HTTP / browser smoke                  | Startup attempted with `npm run start -- --hostname 127.0.0.1`; sandbox rejects listening on port 3000 (`EPERM`). User must start it outside the session                 |
| Actual Nano text/image                | **Not verified**: supported Chrome and user-triggered model setup required                                                                                               |
| Actual Gemini cloud / hybrid fallback | **Not verified**: Firebase/App Check configuration required                                                                                                              |
| Git                                   | User-created commit `91b1826` verified. Current verification fixes, formatting and lockfile remain uncommitted; user requested copy/paste commit commands, now in README |

Build-time type checking is **not disabled**. `experimental.useTypeScriptCli: false` uses the installed TypeScript 5 compiler API because Next's detached `--showConfig` CLI returned empty stdout in this session. Webpack avoids Turbopack's port-requiring CSS worker. No environment permissions were bypassed or system/browser packages changed.

The test config is now `vitest.config.mts` (included in strict checking) to remove Vite's CommonJS/ESM configuration warning. Formatting is intentionally a larger textual diff: most original source was written before dependencies and Prettier were available. No Phase 2 functionality was added.

## Remaining manual actions within Phase 1

1. In a normal terminal, run `npm run start` (uses the verified production build) or `npm run dev`; open http://localhost:3000. Check all three pages, keyboard/mobile layout, notes export, cloud approval controls, and real browser storage/clear behavior. The coding session cannot bind server ports.
2. Follow [SETUP.md](SETUP.md) to configure `.env.local`, Firebase AI Logic and App Check. Keep enforcement enabled. No credentials or debug tokens in chat.
3. Set up supported desktop Chrome and explicitly initialize the device model. No model was downloaded by the agent. Run the [manual provider checklist](SETUP.md#manual-verification) for local text, local image, cloud, genuine hybrid fallback and offline inference in an already loaded tab.
4. Commit these verification changes in the user's normal terminal using the updated README command. The session still has read-only `.git` access; no push is requested.
5. Record actual browser/provider results here; **stop after Phase 1**. Phase 2 requires explicit authorization.

The Chrome built-in-AI getting-started URL timed out twice; the accessible official Prompt API page supplied hardware requirements. Open Repair data/standard inspection is intentionally deferred to Phase 3. Source links and exact setup steps are consolidated in SETUP.md.
