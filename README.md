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

The coding session currently cannot reach npm and has read-only access to `.git`. Your normal terminal can perform those operations without changing system permissions or using `sudo`.

Install the declared packages, including the Firebase JavaScript SDK:

```bash
cd /home/rev/projects/comeback/google_hybrid
npm install --cache .npm-cache
```

Once installation finishes, the coding session can inspect installed types and run the checks. Firebase Console setup is separate; see [SETUP.md](docs/SETUP.md). Do not install Firebase CLI or a global Firebase package for Phase 1.

After verification and the status document have been finalized, create these two commits in your normal terminal:

```bash
cd /home/rev/projects/comeback/google_hybrid
git add .gitignore .npmrc .editorconfig .prettierignore .prettierrc.json .env.example AGENTS.md LICENSE package.json package-lock.json tsconfig.json next-env.d.ts next.config.ts eslint.config.mjs postcss.config.mjs vitest.config.ts
git diff --cached --stat
git commit -m "chore: establish FieldFold application and tooling"
git add src tests README.md docs
git diff --cached --stat
git commit -m "feat: add Phase 1 repair inference lab and privacy boundary"
git status --short
git log -2 --oneline
```

The commands do not push anything. `.env.local`, npm cache and dependencies are ignored. If Git reports that author identity is missing, set your chosen name/email for **this repository only** using `git config user.name "Your Name"` and `git config user.email "your-email@example.com"`, then retry the commit. Do not use `--global` unless you independently want to change all your repositories.
