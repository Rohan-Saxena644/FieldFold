"use client";
import { useRef, useState } from "react";
import { BookOpen, Cloud, Download } from "lucide-react";
import { evidenceManifest, retrieveEvidence } from "@/lib/evidence/catalog";
import { serializeSynthesisPayload } from "@/lib/evidence/synthesis";
import { deviceCategories } from "@/schemas/repair";
import {
  observationOptions,
  symptomOptions,
  type PublicInput,
} from "@/lib/privacy/payload";
import { inferenceService, type SynthesisResult } from "@/lib/ai/service";
import { saveTrace } from "@/lib/storage/db";
import { setupStatus } from "@/lib/firebase/config";
import { downloadFile } from "@/lib/repair/export";
import { AppLink } from "@/components/layout/app-link";

export function EvidenceBrowser() {
  const [description, setDescription] = useState<PublicInput>({
    deviceCategory: "unknown",
    reportedSymptom: "unknown",
    externalObservation: "not inspected",
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [approval, setApproval] = useState<string | null>(null);
  const [result, setResult] = useState<SynthesisResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const matches = retrieveEvidence(description);
  const input = { description, evidenceIds: selected };
  const outbound = selected.length ? serializeSynthesisPayload(input) : "";
  const config = setupStatus();
  function change<K extends keyof PublicInput>(key: K, value: PublicInput[K]) {
    setDescription((old) => ({ ...old, [key]: value }));
    setSelected([]);
    setApproval(null);
    setResult(null);
    setNotice("");
  }
  async function run() {
    if (lock.current || approval !== outbound || !outbound) return;
    lock.current = true;
    setBusy(true);
    setResult(null);
    setNotice("");
    const snapshot = approval;
    setApproval(null); // Consumed even when configuration, attestation or inference fails.
    try {
      const next = await inferenceService.synthesize({
        input,
        approval: snapshot,
      });
      setResult(next);
      try {
        await saveTrace(next.trace);
      } catch {
        setNotice(
          "The attempt finished, but its sanitized trace could not be saved.",
        );
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">THE PUBLIC REPAIR NOTEBOOK</p>
          <h1>Historical evidence.</h1>
          <p className="page-intro">
            Find related reports. Keep uncertainty in view.
          </p>
        </div>
        <BookOpen size={30} />
      </div>
      <section className="panel evidence-panel">
        <h2>A small, attributed collection</h2>
        <p>
          15 selected records from The Restart Project, published by the Open
          Repair Alliance. Five each for computer keyboards, mice and
          headphones. This is a curated sample, not a representative dataset or
          a record of FieldFold community activity.
        </p>
        <p className="small muted">
          Search runs on this device, including offline after application setup.
          Scores rank category and curated symptom overlap; they are not
          probabilities. External observation is not scored because the records
          do not consistently supply it.
        </p>
        <details>
          <summary>Source, license & selection</summary>
          <p>{evidenceManifest.attribution}</p>
          <p>{evidenceManifest.selection}</p>
          <p>
            <a
              href={evidenceManifest.sourceUrl}
              rel="noreferrer"
              target="_blank"
            >
              Pinned source CSV
            </a>{" "}
            ·{" "}
            <a
              href={evidenceManifest.licenseUrl}
              rel="noreferrer"
              target="_blank"
            >
              CC BY-SA 4.0
            </a>
          </p>
          <p className="small">
            Source links need connectivity. Find an original row using its
            public record ID.
          </p>
          <p className="mono small break-word">
            Source SHA-256: {evidenceManifest.sha256}
          </p>
          <p>
            Snapshot: {evidenceManifest.version}. Retrieved{" "}
            {evidenceManifest.retrievedAt}. FieldFold category and symptom
            annotations are shared under the same license.
          </p>
        </details>
      </section>
      <section className="panel evidence-panel">
        <h2>Describe the question with fixed choices</h2>
        <p className="small muted">
          No repair notes, device identifiers or photographs are copied here.
          These choices can leave the device only after you approve a cloud
          comparison.
        </p>
        <fieldset className="public-fields" disabled={busy}>
          <legend className="sr-only">Evidence query</legend>
          <label>
            Device category
            <select
              value={description.deviceCategory}
              onChange={(e) =>
                change(
                  "deviceCategory",
                  e.target.value as PublicInput["deviceCategory"],
                )
              }
            >
              {deviceCategories.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Reported symptom
            <select
              value={description.reportedSymptom}
              onChange={(e) =>
                change(
                  "reportedSymptom",
                  e.target.value as PublicInput["reportedSymptom"],
                )
              }
            >
              {symptomOptions.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            External observation
            <select
              value={description.externalObservation}
              onChange={(e) =>
                change(
                  "externalObservation",
                  e.target.value as PublicInput["externalObservation"],
                )
              }
            >
              {observationOptions.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        </fieldset>
      </section>
      <section className="panel evidence-panel" aria-labelledby="matches-title">
        <h2 id="matches-title">Related historical reports</h2>
        {!matches.length && (
          <p>
            No records for this category in the curated collection. This does
            not mean no repair evidence exists.
          </p>
        )}
        {matches.map(({ record: r, score, reasons }) => (
          <article className="evidence-card" key={r.source.id} id={r.source.id}>
            <div className="inline-heading">
              <h3>{r.source.partner_product_category}</h3>
              <span className="state-tag">
                Reported: {r.source.repair_status}
              </span>
            </div>
            <p>{r.source.problem}</p>
            <p className="small muted">
              Historical source text; not instructions for your device. Outcome
              not independently verified.
            </p>
            <p className="small">
              {reasons.join(" · ")} · rank score {score}
            </p>
            <p className="mono small">
              {r.source.id} · {r.source.data_provider} · source record{" "}
              {r.sourceRow}
            </p>
            <label className="export-choice">
              <input
                type="checkbox"
                disabled={busy}
                checked={selected.includes(r.source.id)}
                onChange={(e) => {
                  setSelected((old) =>
                    e.target.checked
                      ? [...old, r.source.id].sort()
                      : old.filter((id) => id !== r.source.id),
                  );
                  setApproval(null);
                  setResult(null);
                }}
              />
              Include this public record in the cloud comparison
            </label>
          </article>
        ))}
      </section>
      <section className="panel evidence-panel" aria-busy={busy}>
        <h2>Optional cloud comparison</h2>
        <p>
          Review the exact request before each attempt. The result can suggest
          cautious hypotheses and safe external observations. A similar
          historical report cannot establish the cause or safety of this device.
        </p>
        {(!config.firebase || !config.appCheck || !config.model) && (
          <p className="notice warning">
            Cloud setup is incomplete. Offline search remains available.{" "}
            <AppLink href="/privacy">Setup & privacy</AppLink>
          </p>
        )}
        {selected.length ? (
          <>
            <details className="payload-preview" open>
              <summary>Inspect exact generation request</summary>
              <p className="small">
                Cloud model: {config.model ?? "not configured"}. Firebase adds
                model settings, protocol and authentication metadata. Google
                receives network metadata and App Check attestation.
              </p>
              <pre tabIndex={0}>{outbound}</pre>
            </details>
            <label className="approval">
              <input
                type="checkbox"
                disabled={busy}
                checked={approval === outbound}
                onChange={(e) =>
                  setApproval(e.target.checked ? outbound : null)
                }
              />
              <span>
                I reviewed these fixed choices and public records and approve
                cloud processing for this one attempt.
              </span>
            </label>
            <button
              className="button"
              disabled={busy || approval !== outbound}
              onClick={run}
            >
              <Cloud size={16} />
              {busy ? "Comparing…" : "Compare selected evidence"}
            </button>
          </>
        ) : (
          <p className="muted">
            Select at least one historical record to prepare a request.
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <div aria-live="polite">
          {result && (
            <div className="structured-result">
              <p className="mono small">
                SDK source: {result.trace.source} · {result.trace.durationMs} ms
                total · {result.trace.inferenceDurationMs ?? "—"} ms inference
              </p>
              {!result.ok ? (
                <p className="notice warning">{result.error.message}</p>
              ) : (
                <>
                  <h3>Unverified hypotheses · review required</h3>
                  {result.data.hypotheses.map((h, i) => (
                    <div key={i}>
                      <p>{h.statement}</p>
                      <p className="small">
                        Related reports:{" "}
                        {h.evidenceIds.map((id) => (
                          <a href={`#${id}`} key={id} className="citation">
                            {id}
                          </a>
                        ))}
                      </p>
                    </div>
                  ))}
                  <h3>Still unknown</h3>
                  <ul>
                    {result.data.unknowns.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                  <h3>Safe external observations</h3>
                  <ul>
                    {result.data.suggestedChecks.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                  <p className="small muted">
                    Citations identify supplied reports; they do not prove the
                    hypothesis. Keep this comparison separate from direct
                    observations.
                  </p>
                  <button
                    className="button secondary"
                    onClick={() =>
                      downloadFile(
                        new Blob(
                          [
                            JSON.stringify(
                              {
                                format: "fieldfold-evidence-comparison",
                                version: 1,
                                input,
                                result: result.data,
                                trace: result.trace,
                                provenance: evidenceManifest,
                                warning:
                                  "Unverified hypotheses, not a diagnosis. May reveal your fixed-choice description.",
                              },
                              null,
                              2,
                            ),
                          ],
                          { type: "application/json" },
                        ),
                        "fieldfold-evidence-comparison.json",
                      )
                    }
                  >
                    <Download size={15} />
                    Export comparison
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <p className="small muted">
          Comparison results stay in this tab until exported. Only sanitized
          timing and routing metadata is saved in the{" "}
          <AppLink href="/observatory">privacy observatory</AppLink>.
        </p>
      </section>
    </>
  );
}
