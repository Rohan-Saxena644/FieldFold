# FieldFold

### Give broken things a second life.

A private repair journal for small electronics and community workshops. Capture what happened, distinguish observations from hypotheses, and preserve what you learned—even when the app server is unavailable.

## What it does

- **Repair passports:** device details, local photos, observations, attempts, timelines and reported outcomes.
- **Offline workshop:** saved drafts, a searchable repair library and a production service-worker shell.
- **Private AI:** Firebase AI Logic routes private text/images through `ONLY_ON_DEVICE`, with no silent cloud fallback.
- **Historical evidence:** deterministic local search across 15 attributed Open Repair Alliance records. Optional cloud comparison requires exact request review and per-attempt approval.
- **Privacy observatory:** inspect requested policy, SDK-reported source, measured timing and safe errors without saving prompts or photographs in telemetry.
- **Portable records:** JSON, readable text and reviewed ORDS field-aligned CSV exports.

AI hypotheses remain unverified. Historical reports are a small curated sample, not repair instructions or evidence of success rates. Optional community contributions are disabled by default.

## Run locally

Requires Node.js 22+ and npm.

```bash
npm ci
npm run build -- --webpack
npm run start
```

Open **http://localhost:3000**. Wait for the offline-ready indicator before testing an offline reopen. Browser storage is local to each origin and is not a backup.

For development, use `npm run dev -- --port 3001` to avoid interference from a production service worker.

## Optional AI setup

The manual workflow needs no credentials. For AI, copy `.env.example` to `.env.local` if that file does not already exist, then fill the Firebase web configuration and App Check site key. Enable Firebase AI Logic with the Gemini Developer API and keep App Check enforced. Supported Chrome and a separately initialized model are required for local inference.

Follow [setup instructions](docs/SETUP.md). Never commit `.env.local` or debug tokens. Keep community contributions disabled for the current release.

## Built with

Next.js App Router · React · TypeScript · Tailwind CSS · Firebase AI Logic · Dexie / IndexedDB · Zod

Private records stay in browser storage. Cloud requests are reconstructed from fixed-choice fields and selected bundled evidence. No authentication system or separate application backend is required.

## Verification and demo

Lint, typecheck, production build and **97 unit tests** pass. **13 isolated Firefox checks** cover persistence, photos, consent reset and cold reopening after the origin server stops. A real Firebase AI Logic cloud comparison succeeded in the local production build: the SDK reported `cloud`, with 3.154 seconds inference time. App Check used a registered local debug token; deployed reCAPTCHA attestation is not verified. Chrome Nano and hybrid inference remain unverified.

The **2:00 silent, English-subtitled walkthrough** shows the repair workflow and the validated Firebase result. Upload `artifacts/demo/fieldfold-demo.webm`; the SRT and YouTube description are beside it. Generated video files stay local and are excluded from Git.

- [Project status and validation](docs/PROJECT_STATUS.md)
- [Release and hosting guide](docs/RELEASE.md)
- [Demo recording plan](docs/DEMO_SCRIPT.md)
- [Evidence provenance and privacy boundaries](docs/PHASE_3_VERIFICATION.md)

## License and attribution

Application source: [Apache-2.0](LICENSE).

The selected historical records were published by the **Open Repair Alliance** and contributed by **The Restart Project**. The subset and FieldFold annotations retain [CC BY-SA 4.0](src/data/ora/LICENSE.txt). See the [pinned source and transformation record](src/data/ora/manifest.json). No endorsement is implied.

Built for **#BuildHybridAI 2026**.
