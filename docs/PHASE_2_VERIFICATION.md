# Phase 2 manual verification

Automated data/routing/cache-policy tests and the production build pass. These steps still need a real browser. Nothing below has been claimed as completed provider or browser execution by the coding session.

## Prepare

1. In your normal terminal, run `npm run build -- --webpack`, then `npm run start`. Open http://localhost:3000. No Firebase configuration is needed for the manual repair workflow.
2. Wait for **Application ready offline**. If the browser reports an offline update waiting, save work, close all FieldFold windows/tabs (including an installed app), and reopen. Do not clear site data to update; that would delete local repairs.
3. Keep production testing on port 3000 and development on port 3001. A production worker can otherwise intercept the development server. These ports have separate local libraries.

## Repair capture and recovery

- Open New repair. Enter a name and synthetic symptoms/private notes. Wait for **Draft saved on this device**. Reload: all saved fields should return with a recovery notice.
- Add a JPEG or PNG up to 5 MB; reload and verify the photograph returns. Unsupported MIME/signature and oversized files should fail with an actionable message.
- Where supported, use the camera picker. Desktop browsers may show a file chooser instead; no camera capability is assumed.
- Create the passport. It should open at `/repairs/workspace#<uuid>`. The fragment stays out of HTTP requests. The old capture should be consumed, so the next New repair starts blank.
- Complete another capture, choose Discard draft and confirm. Existing passports must remain untouched.

## Workspace, provenance and archive

- Edit device details and Save. Record an observed fact, a user report and a hypothesis. They should have different labels. Edit/review an entry and reload to verify persistence.
- Tick a non-hazardous inspection check. Record a past attempt and its observed result. Save an outcome, return to the library and check In progress/Finished filters and search.
- Reopen the saved repair, set its outcome back to In progress and verify the timeline records the real changes.
- Open one passport in two tabs. Save a change in the first. Try a stale save in the second: it must report a conflict and retain the first tab’s data. Copy unsaved second-tab edits before reloading.
- Replace/remove a photograph. Download the original before removal if you need it. Confirm changing the image requires the appropriate AI modality readiness check again.
- Attempt to leave with unsaved workspace edits: expect the browser’s navigation warning where supported. Capture is autosaved, but workspace edits/additions require Save/Add. Forced shutdown, mobile tab eviction and browser-cleared data are not protected by a navigation warning.

## Exports and clearing data

- Export JSON and readable text. Check IDs, symptoms, evidence labels, attempts, outcome and timeline against the saved passport.
- Private notes and resized image are excluded by default. Explicitly include them and export again. Other fields/AI drafts can still contain identifying information; no export is automatically anonymous or approved for sharing.
- Download the original photograph and compare with your upload. JSON contains only the resized copy when selected, not the original binary.
- Use Clear lab data: repair records/photos must remain. To test removal, export first, open Settings & privacy, type DELETE and delete local repair data. Only repair passports, capture drafts and their images should disappear; app shell and lab traces are separate.

## Actual offline workflow

1. After the application reports offline readiness, use browser DevTools offline mode or disconnect the network.
2. Reload the library. Existing repairs should load. Open New repair, create a manual repair with a photo, record an observation/attempt, and export it while offline.
3. Reload that workspace and the library again. Verify saved data remains. Close and reopen the installed app/tab while still offline to verify a cold application load.
4. Restore connectivity. All local records must remain; no synchronization or publication should happen. The service worker only requests declared shell assets during installation/update.
5. Test an interrupted first installation in a separate test profile/origin. It must not report ready before all declared cache files install. Existing successfully installed caches must survive a failed new build installation.

The worker is production-only and scope `/`. It does not cache private requests, Firebase responses, arbitrary URLs or Next RSC traffic. An offline cache that is manually deleted/corrupted can return an honest 503 and require reconnection. Offline app readiness is separate from Gemini Nano readiness.

## Optional genuine local AI

Complete Firebase/Chrome setup in [SETUP.md](SETUP.md) first. No browser/model installation is performed automatically by the coding agent.

1. Save a synthetic repair with a short symptom description and optional photo. The local AI payload is capped at 2,000 text characters; the complete manual record can be longer.
2. Check matching text/image availability, then explicitly initialize the model. Only initialize when you approve its potential download.
3. Run Analyze locally. Confirm the SDK-reported source and actual measured call duration. Unknown must stay unknown. An unavailable model must not send private data to the cloud.
4. Review the output. Apply it: existing user data must be preserved and the new AI entries must be labeled **unverified hypotheses**. Correct an entry and classify it as reported/observed/hypothesis yourself. Its AI origin must remain visible.
5. Disconnect after successful setup and repeat on an already prepared model. Inspect DevTools network with synthetic data: no repair notes or image data may leave the device. Do not share HARs containing credentials or real private data.
6. Inspect the Inference Lab trace. Workspace executions should use task `repair-passport`, policy `local`, actual source, measured duration, and no identifying data.

No historical evidence or community publishing exists in this phase. Phase 3 requires explicit authorization.
