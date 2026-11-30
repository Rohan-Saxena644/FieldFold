# FieldFold: release and hackathon handoff

Updated 2026-12-01. Phases 3–5 are implemented. Earlier code was pushed from the user's terminal. A real cloud comparison succeeded in the local production build. No hosting deployment, YouTube upload or Devpost submission has been performed.

## Deadline and destinations

Official deadline: **30 November 2026 at 14:00 PST = 22:00 UTC = 1 December at 03:30 IST**. Submit early enough to recover from upload or form problems. [Official schedule](https://firebasehybridaihackathon.devpost.com/details/dates).

| Deliverable | Destination                                                               | What to do                                                                                                                               |
| ----------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Source      | [Rohan-Saxena644/FieldFold](https://github.com/Rohan-Saxena644/FieldFold) | Existing `origin`. Review, commit, push from your terminal and confirm the repository is public.                                         |
| Hosted app  | [Vercel import](https://vercel.com/new)                                   | Import the GitHub repository, use Next.js and the included `vercel.json`. Follow the setup below.                                        |
| Video       | [YouTube Studio](https://studio.youtube.com/)                             | Upload `artifacts/demo/fieldfold-demo.webm` (2 minutes, silent, English captions). Set visibility to **Public**.                         |
| Submission  | [#BuildHybridAI Devpost](https://firebasehybridaihackathon.devpost.com/)  | Enter the Web/Chrome category, repository, public YouTube video, description and testing instructions. Complete the final submit action. |

The [official rules](https://firebasehybridaihackathon.devpost.com/rules) require a public open-source repository with functional source and instructions, actual Firebase AI Logic use, an English description, and a public YouTube demonstration no longer than three minutes. Provide working testing access; hosting is strongly encouraged. Disclose pre-existing work and what changed during the contest. Do not include secrets or personal information. Keep judging access available through the judging period. Read the rules yourself for eligibility and submission terms; the account owner makes those declarations.

## Fastest useful order

1. **Commit the final verified changes.** The live cloud comparison and final recording are complete; Chrome Nano and hybrid fallback are unverified. Keep the local debug token out of Git.
2. **Deploy and configure production App Check.** Leave optional Firestore contributions disabled. Register the deployed hostname and use production App Check attestation; local debug-token validation does not verify a hosted domain. Confirm public access and save the app URL.
3. **Upload the video.** Publish `artifacts/demo/fieldfold-demo.webm` to YouTube. Check playback while signed out and copy the URL.
4. **Submit.** Paste `SUBMISSION.md`, replace the hosted-app and video links, complete originality/disclosure fields, and confirm the Devpost entry is submitted.

## Source handoff

Review the existing uncommitted work, including the new untracked files:

```bash
git status --short
git diff --check
npm run lint
npm run typecheck
npm test
npm run format:check
npm run build -- --webpack
git add -A
git diff --cached --stat
git diff --cached --check
git commit -m "feat: ship offline repair journal and privacy-bounded evidence workflows"
git branch --show-current
```

Then push the branch you intend to publish. For a checked-out `main` branch:

```bash
git push -u origin main
```

Use your actual branch if different. No force push is needed. Confirm `.env.local`, tokens, browser profiles and `test-results/` are not staged; they are ignored. The repository root `LICENSE` covers source code; preserve `src/data/ora/LICENSE.txt` and provenance for the separately licensed dataset.

## Hosting without adding a backend

Vercel is the prepared path because this is a standard Next.js app. The included `vercel.json` uses `npm ci` and `npm run build -- --webpack`, including the `postbuild` worker generation. Keep the Next.js output-directory default; do not point Vercel at `public/` or `.next/static`. No separate database or server is needed for the journal. [Vercel build configuration](https://vercel.com/docs/builds/configure-a-build).

In Vercel’s import flow, select this repository and a permitted no-cost account/plan; do not accept a paid upgrade. Configure the public client variables from `.env.example` for the Production environment. The browser receives `NEXT_PUBLIC_*` values by design; server keys and debug tokens do not belong there. Keep `NEXT_PUBLIC_APPCHECK_DEBUG=false` and `NEXT_PUBLIC_COMMUNITY_CONTRIBUTIONS=false`. Rebuild after changing environment values. [Environment variable behavior](https://vercel.com/docs/environment-variables).

For the final hosting domain, register the appropriate production reCAPTCHA Enterprise/App Check configuration and API restrictions in the Firebase project. Keep AI Logic enforcement on. Do not weaken enforcement to make a demo work. A debug token is only for local loopback testing; the local recording used the production build on port 3001 with the registered token. Set `NEXT_PUBLIC_APPCHECK_DEBUG=false` for hosting and configure real production-domain attestation before enabling hosted cloud requests.

After deployment:

- Open `/repairs/new`, create a clearly labeled demo record, reload and find it in `/repairs`. The judge’s origin/profile starts with its own empty library.
- Open `/evidence`, choose a supported category and inspect the 15-record source attribution. Approve one cloud comparison only after reading its request and configuration.
- Inspect `/observatory`: source must be SDK-reported, unknown stays unknown, duration must come from the actual attempt.
- Check `/sw.js` returns JavaScript with no-cache headers and `/manifest.webmanifest` is present. Wait for the offline-ready status; save work and close all windows for a pending update to activate.
- Reopen in a signed-out browser session and verify judges do not encounter a Vercel login/protection screen. Keep the link available for judging.
- Keep Firestore contributions closed. They are optional and do not justify spending release time on infrastructure or claiming unverified community activity.

Chrome model availability, hardware requirements and permitted production-origin use still need real verification. A hosted HTML page does not prove that Nano is ready. Follow the [Firebase hybrid setup](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) and current Chrome requirements.

## Claims supported now

Automated code checks, real-source verification, HTTP responses and isolated Firefox manual/offline smoke checks are recorded in `PROJECT_STATUS.md`. Browser screenshots and the smoke report are generated under ignored `test-results/phase4/`. They contain explicitly labeled synthetic test fixtures and are QA artifacts, not genuine repair activity or AI evaluations.

Not yet evidenced in this session: actual Nano text/image inference, hybrid fallback, production-domain reCAPTCHA attestation, Firestore emulator/deployment, Chrome model availability, public deployment, video upload or final submission. Cloud synthesis was successfully exercised in the local production build using the registered App Check debug token.

## Generated silent walkthrough

`artifacts/demo/fieldfold-demo.webm` is a local 2:00 silent walkthrough with burned-in English captions; `fieldfold-demo.srt` is also available. It uses production-build Firefox captures, a clearly labeled sample repair and one successful Firebase AI Logic cloud comparison. It does not prove Nano, hybrid fallback or production-domain attestation. YouTube accepts WebM ([supported formats](https://support.google.com/youtube/troubleshooter/2888402)). Use `youtube-description.txt` to preserve attribution and scope. The video is ignored by Git and must be uploaded separately.
