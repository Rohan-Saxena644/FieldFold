# FieldFold

**Give broken things a second life.**

A private repair workbench for community repair cafés, volunteers and people investigating everyday devices. Phase 1 establishes the visual shell and validates the architecture for Firebase AI Logic hybrid inference. Repair passports, historical evidence and offline application loading are future phases.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The shell, privacy information and manual observation draft work without Firebase credentials. Inference requires the configuration in [docs/SETUP.md](docs/SETUP.md). Use Node 22 or later; development inspection found Node 26.13.1 and npm 11.20.0.

## Included in Phase 1

- Workshop-inspired overview, responsive shell, Inference Lab and settings/privacy page.
- Central Firebase AI Logic service: `ONLY_ON_DEVICE`, `PREFER_ON_DEVICE`, `ONLY_IN_CLOUD`.
- Explicit Chrome model initialization; text and local-only JPEG/PNG smoke-test paths.
- Bounded cloud fields, exact generation-request preview, per-attempt approval and App Check.
- Zod-validated results, safe observation checklist vocabulary and sanitized error handling.
- SDK-reported source or unknown, measured duration, up to 30 local metadata traces.
- IndexedDB preferences/history, clear-data action and manual-notes export.

No provider results, performance measurements or community records are seeded. No AI inference success is claimed until verified against a real provider.

## Architecture

`React lab → typed AI service → privacy validation → Firebase AI Logic → Chrome Gemini Nano / cloud Gemini`

Private notes and image data enter only the local policy. Cloud-eligible inputs contain three enum fields; private free text is not redacted and forwarded. Hybrid fallback is the SDK’s decision, not application code pretending to switch models. Separate local/cloud named Firebase instances ensure App Check is initialized before cloud AI, without starting attestation for private local operations.

The preview is exactly the argument passed to `generateContent`. Firebase adds its own model settings and protocol/authentication metadata; this is not a raw HTTP capture. The image is resized locally to at most 1280 pixels and re-encoded without original metadata. It remains sensitive and local-only.

## Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm run format:check
```

Tests use synthetic identifiers, Firebase test doubles and fake IndexedDB. They do not prove real Gemini execution, universal sensitive-data detection or real-browser persistence. See [project status](docs/PROJECT_STATUS.md) for actual verification results and blockers, and [manual verification](docs/SETUP.md#manual-verification) for provider tests.

## Scope and limits

The local draft is memory-only and clears on reload; export it to keep your notes. A complete repair database, PWA, offline reloads, historical dataset, Firestore, account system and deployment are not part of Phase 1. No hazardous repair instructions or safety determinations are supported. No datasets are bundled; future third-party dataset licenses will remain separate from the source license.

Source code: [Apache 2.0](LICENSE).

## Side-terminal commands for this restricted session

Dependencies are installed and the initial commit is `91b1826`. The session can run checks, but cannot bind a local server port or write `.git`.

Verified: lint, strict type checking, 43 unit tests, formatting, and the production build using Webpack. The default Turbopack build cannot run inside this sandbox because its CSS worker binds a port. To reproduce the verified build:

```bash
npm run build -- --webpack
```

`next.config.ts` uses the supported TypeScript compiler API path (`experimental.useTypeScriptCli: false`) with installed TypeScript 5.9.3. Build-time type checking remains enabled; the detached CLI path returned empty configuration output in this environment.

Start the app in your normal terminal and open http://localhost:3000:

```bash
cd /home/rev/projects/comeback/google_hybrid
npm run start
```

Use `npm run dev` instead while developing. Firebase Console and Chrome setup for genuine inference are in [SETUP.md](docs/SETUP.md). Do not install Firebase CLI or a global Firebase package for Phase 1.

Commit the verification fixes, formatting and generated lockfile in your normal terminal:

```bash
cd /home/rev/projects/comeback/google_hybrid
git add -A
git diff --cached --stat
git commit -m "fix: verify Phase 1 against installed Firebase SDK"
git status --short
```

These commands do not push. `.env.local`, npm cache and dependencies are ignored. No new commit has been made by the coding session.
