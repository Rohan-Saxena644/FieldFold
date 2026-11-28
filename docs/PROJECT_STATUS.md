# FieldFold project status

Updated: 2026-11-28. **Phase 1 partially completed: source implementation written; dependency installation and verification blocked by this session’s environment.** No later phase is authorized. Do not start Phase 2 automatically.

## Product and roadmap

FieldFold — “Give broken things a second life.” Private repair intelligence for small consumer electronics, community repair cafés and volunteers. Private by default; intelligent offline; more knowledgeable when connected. Target: a polished Web/Chrome entry for Google's #BuildHybridAI 2026.

1. **Phase 1, current:** foundation, genuine Firebase hybrid integration, Inference Lab, privacy boundary, minimal local persistence, setup and validation. Finish the blocked checks and commits before calling implementation complete.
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

| Files | Responsibility |
| --- | --- |
| `src/app/{page,layout}.tsx`, `globals.css`, `icon.svg` | Overview, document shell, responsive visual system and original mark |
| `src/app/lab/page.tsx`, `src/components/inference/lab.tsx` | Live lab controls, local/manual draft, payload review, results and traces |
| `src/app/privacy/page.tsx`, `src/components/layout/shell.tsx` | Setup/privacy information, navigation and network indicator |
| `src/lib/firebase/{config,client}.ts` | Environment, browser guard, named singletons, App Check |
| `src/lib/ai/{service,device,image,errors}.ts` | Three policies, readiness, image handling, safe error taxonomy |
| `src/lib/privacy/payload.ts` | Strict public allowlist, request construction and approval validation |
| `src/schemas/repair.ts`, `src/types/inference.ts` | Runtime schemas and typed result/trace contracts |
| `src/lib/storage/db.ts` | Minimal IndexedDB preferences and metadata |
| `tests/*.test.ts`, `vitest.config.ts` | Targeted automated validation with test doubles |
| `README.md`, `docs/SETUP.md`, `AGENTS.md` | Start commands, precise Firebase/Chrome setup, manual verification and enduring constraints |

## Decisions and practical limits

- No second AI SDK, backend, auth, Firestore, dataset, service worker, analytics or paid infrastructure. No unnecessary UI framework/animation dependency. CSS transitions respect reduced motion; system sans/monospace avoid external font downloads.
- A public-field allowlist is stronger than a free-text “this is safe” checkbox. Synthetic identifier tests validate this particular construction pathway, not universal sensitive-data detection.
- The preview is the exact `generateContent` argument. The Firebase SDK additionally supplies fixed model/schema settings and protocol/authentication metadata. This is not a raw HTTP request capture. App Check and cloud calls expose ordinary network metadata to Google.
- Named Firebase instances share the same project config but isolate local-only initialization from cloud attestation. Firebase source inspection showed App Check is captured when AI Logic is constructed; initialization order matters.
- Model availability is checked using Chrome's Prompt API; all inference and model initialization use `firebase/ai`. No readiness check triggers a download. SDK initialization is exposed only through an explicit user action.
- Source is mapped from `response.inferenceSource`, never from requested mode. Unknown remains unknown. Failure traces retain the reported source when parsing fails after a response.
- Offline inference is intended for an already loaded tab with a prepared model. Offline reload/installability and durable repair drafts belong to Phase 2. Browser storage is not claimed to be encrypted or protected against same-origin script access.
- Cloud model is configurable (`NEXT_PUBLIC_GEMINI_MODEL`); example is `gemini-3.5-flash-lite`, listed by the official supported-model page when reviewed. Do not use deprecated Gemini 2.5 defaults.
- Selected primary package versions were verified through npm registry metadata via the web tool: Next 16.4.6, React 19.3.1, Firebase 13.4.0. The shell cannot install them yet. Exact **installed** SDK types/exports and compatible resolved dependency versions remain unverified. No lockfile has been fabricated.
- Official Firebase guides and upstream SDK source were inspected for `getAI`, `getGenerativeModel`, `GoogleAIBackend`, inference modes, `initializeDeviceModel(callback)`, `generateContent`, schemas and source reporting. Replace assumptions with installed type/source inspection as soon as dependencies are available.

## Actual environment and verification

Initial repository: empty, main branch with no commits. Linux Mint context; Node **26.13.1**, npm **11.20.0**. Approximately **78 GB free** on the project/profile filesystem. Firefox exists. Chrome/Chromium executable and `/opt/google/chrome` were not found. No system/browser changes or model downloads were performed. No Firebase credentials supplied.

| Check | Actual result |
| --- | --- |
| Dependency installation | **Blocked**: repeated `npm install --cache .npm-cache --fetch-retries=0 --fetch-timeout=10000` fails `ENOTFOUND registry.npmjs.org`; shell reports sandbox networking disabled |
| Installed SDK inspection | **Pending**: no node_modules available; official docs and upstream source inspected instead |
| `npm run lint` | **Could not execute**: `eslint: not found`, exit 127 |
| `npm run typecheck` | **Could not execute**: `tsc: not found`, exit 127 |
| `npm test` | **Could not execute**: `vitest: not found`, exit 127 |
| `npm run build` | **Could not execute**: `next: not found`, exit 127 |
| Formatting | Configured; formatter unavailable until install |
| JSON syntax | package.json, tsconfig.json, .prettierrc.json parsed successfully with Node |
| Ignore paths | `git check-ignore` confirms .env.local, npm cache and node_modules are ignored |
| App start / HTTP / browser smoke | **Not run**: Next unavailable; no supported Chrome |
| Actual Nano text/image | **Not verified** |
| Actual Gemini cloud / hybrid fallback | **Not verified** |
| Commits | **Blocked**: `git add` fails creating `.git/index.lock` because `.git` is mounted read-only. No commits created, no push attempted |

Do not describe the app as passing checks or Phase 1 as fully implemented until installation, installed-API review, checks and start smoke succeed. Even then, report provider runtime verification separately.

## Required next actions within Phase 1

1. User will use their normal side terminal; exact commands are in README.md. Install locally with `npm install --cache .npm-cache`. Do not attempt to bypass the sandbox. Retain the genuine generated lockfile.
2. Inspect installed Firebase declarations/exports and hybrid implementation; verify exact signatures and default model behavior. Check dependency compatibility and pin resolved direct versions where appropriate.
3. Run `npm run format`, lint, typecheck, tests and production build; fix real failures. Start the app and smoke-test all three routes. Perform browser UI QA if available without installing a browser automatically.
4. The user elected to create commits in a separate terminal; two exact commit commands are included in README.md. Finalize verification before they run those commands. The explicit user request was “make commits as well.” Do not claim commits exist before `git log` confirms them. If permissions cannot change, the user must commit locally.
5. User completes the exact Console and Chrome instructions in [SETUP.md](SETUP.md). No secrets in chat. Configure `.env.local`, keep App Check enforced, and explicitly initiate any model download themselves.
6. Run the [manual provider verification checklist](SETUP.md#manual-verification). Record actual local/cloud/hybrid/image results and blockers. Check Chrome hardware eligibility; disk space alone is insufficient.
7. Update this status with real command results/commit IDs; **stop after Phase 1**. Phase 2 requires a new explicit authorization.

The Chrome built-in-AI getting-started URL timed out twice; the accessible official Prompt API page supplied hardware requirements. Open Repair data/standard inspection is intentionally deferred to Phase 3. Source links and exact setup steps are consolidated in SETUP.md.
