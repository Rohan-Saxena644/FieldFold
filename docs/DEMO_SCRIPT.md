# Final silent demo

The finished recording is `artifacts/demo/fieldfold-demo.webm`. It is two minutes long, uses burned-in English captions, and has no audio track. It was captured from the production build in an isolated Firefox profile.

| Time      | Screen                                             | Caption focus                                                                                       |
| --------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 0:00–0:14 | Overview and new repair                            | A sample repair starts with a device, reported symptoms and unknowns.                               |
| 0:14–0:27 | Local draft and recovery                           | Notes save in the browser and return after refresh.                                                 |
| 0:27–0:56 | Passport, observation, attempt, outcome and export | Reported details, observations, attempts and user-reported outcomes stay distinct.                  |
| 0:56–1:10 | Portable export and repair library                 | A JSON copy excludes private notes by default; the local library keeps the passport.                |
| 1:10–1:26 | Historical evidence                                | On-device search shows attributed reports and source details.                                       |
| 1:26–1:34 | Exact request review                               | The reviewed cloud request contains fixed choices and selected public records.                      |
| 1:34–1:44 | Firebase AI result                                 | A real, approved cloud comparison returns an unverified hypothesis, unknowns and safe observations. |
| 1:44–1:52 | Privacy observatory                                | The trace reports the SDK source and measured duration.                                             |
| 1:52–2:00 | Close                                              | Private by default. Useful offline. More knowledgeable when connected.                              |

The recording's successful comparison reported SDK source `cloud` and 3,154 ms inference time. It used a registered local App Check debug token in Firefox. It does not demonstrate Chrome Nano, hybrid fallback or production-domain reCAPTCHA attestation. AI statements remain unverified and cite only the selected public reports.

Upload the WebM to public YouTube. `artifacts/demo/fieldfold-demo.srt` is the subtitle sidecar and `youtube-description.txt` is ready to paste. Generated video assets are ignored by Git.
