# Devpost draft — review before submitting

Project: **FieldFold**

Tagline: **Give broken things a second life. Private repair notes, useful offline, informed by evidence when connected.**

Platform: **Web / Chrome**

Repository: https://github.com/Rohan-Saxena644/FieldFold — confirm public access after pushing.

Hosted app: **[add URL after deployment and production-domain App Check setup]**

Public YouTube demonstration: **[add URL after uploading `artifacts/demo/fieldfold-demo.webm`]**

## Inspiration

A repair begins with incomplete information: a symptom someone reported, a photograph, a check that was tried, and a result that might otherwise be forgotten. Community workshops need a useful record before they need another chat window. FieldFold gives those observations a durable home while keeping private device details out of cloud requests.

## What it does

FieldFold captures a repair passport, stores its photograph and draft locally, separates observations from hypotheses, and records attempts and user-reported outcomes. Saved records and the installed application shell remain usable without the origin server. Exports let the user keep a copy.

A historical evidence browser contains 15 genuine, attributed Open Repair Alliance records contributed by The Restart Project. Search is local and deterministic. This deliberately small collection is not representative of repair success rates. Each report retains its source ID, reported outcome and provenance.

When the user chooses cloud comparison, they select fixed-choice descriptors and public reports, inspect the exact request and approve that attempt. Private free text and photographs cannot enter that builder. Generated hypotheses remain unverified; citations must reference selected records, and suggestions are limited to non-hazardous external observations.

## How we built it

The app uses Next.js App Router, strict TypeScript, Tailwind, Dexie, Zod and Firebase AI Logic. Inference is centralized in `src/lib/ai`. Private text/images are restricted to `ONLY_ON_DEVICE`; the lab exercises `PREFER_ON_DEVICE` only for approved fixed-choice requests; evidence comparison uses `ONLY_IN_CLOUD`. App Check remains enforced for cloud-eligible actions.

The privacy observatory reports requested policy, SDK-reported source or unknown, measured duration and safe error codes. It stores no prompts, photos or provider messages. A strict local repository validates saved data and uses transactional, revision-checked writes to prevent silent stale-tab overwrites.

## Challenges and decisions

The hard boundary is deciding what may leave the device. FieldFold avoids treating redacted private prose as cloud-safe: it builds public requests from a small vocabulary and known public evidence. Another challenge is showing history without implying certainty. Reported outcomes and curated matches are displayed as limited evidence, while hypotheses stay distinct from observations.

Offline behavior also requires more than a cached homepage. The service worker caches a versioned set of application shells and assets; private records stay in IndexedDB. Updates wait for open app windows to close so cached HTML and code belong to the same build.

## Validation and limitations

The production build and 13 isolated Firefox browser checks passed. On 1 December 2026, one approved Firebase AI Logic comparison succeeded in the local production build in Firefox. The SDK reported `cloud`; measured inference time was 3,154 ms, and the returned structured result passed application validation. App Check used a registered local debug token. Production-domain reCAPTCHA attestation, Chrome Nano text/image inference, hybrid fallback, and Firestore rules execution/deployment were not verified. Optional contributions remain disabled. No users, repair success rates, or community activity are claimed.

## What comes next

Expand the evidence collection with explicit provenance and review, test the repair workflow with real workshop volunteers, and measure how well the uncertainty labels help people keep useful records. Broader datasets and stronger evaluation should come before stronger diagnostic claims.

## Testing instructions

Open the hosted URL without an account. Create an example repair, refresh, add an observation and save an outcome. Search the historical collection. Each browser/origin has its own local library. Cloud comparison requires an exact request review and one-attempt approval.

The demo records the verified Firefox cloud comparison. On-device inference and hybrid fallback need a supported Chrome/Nano environment and remain unverified. Before hosting with cloud AI enabled, configure App Check for the deployed domain; the local debug token is for development only and must not be deployed or committed. Local setup instructions are in `docs/SETUP.md`; source and privacy details are in `docs/PHASE_3_VERIFICATION.md`.

## Disclosure to complete

Describe the actual work built during the contest dates and any pre-existing work. Review Git history before making dates/originality claims. AI coding assistance was used for implementation and review. Third-party dependencies retain their respective licenses. The 15-record Open Repair Alliance/The Restart Project subset and FieldFold annotations are CC BY-SA 4.0 with pinned provenance; source code is Apache-2.0. No third-party endorsement is implied.
