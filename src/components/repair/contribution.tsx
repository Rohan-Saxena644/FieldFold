"use client";
import { useState, useRef } from "react";
import { deviceCategories } from "@/schemas/repair";
import { symptomOptions, observationOptions } from "@/lib/privacy/payload";
import {
  contributionOutcomes,
  serializeContribution,
  type Contribution,
} from "@/lib/community/payload";
import {
  contributionsEnabled,
  publishContribution,
} from "@/lib/community/publish";
import { downloadFile } from "@/lib/repair/export";
import { useUnsavedGuard } from "./shared";

export function ContributionPanel() {
  const [data, setData] = useState<Contribution>({
    schemaVersion: 1,
    deviceCategory: "unknown",
    reportedSymptom: "unknown",
    externalObservation: "not inspected",
    outcome: "unrepaired",
    license: "CC0-1.0",
  });
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [approval, setApproval] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attempted, setAttempted] = useState(false);
  const lock = useRef(false);
  useUnsavedGuard(busy);
  if (!contributionsEnabled()) return null;
  const request = documentId ? { documentId, data } : null;
  const outbound = request ? serializeContribution(request) : "";
  function change(key: keyof Contribution, value: string) {
    setData((old) => ({ ...old, [key]: value }));
    setDocumentId(null);
    setApproval(null);
  }
  async function submit() {
    if (lock.current || !request || approval !== outbound || attempted) return;
    lock.current = true;
    setBusy(true);
    setAttempted(true);
    setApproval(null);
    try {
      const result = await publishContribution(request, outbound);
      setMessage(result.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Optional community contribution</h2>
      <p className="small muted">
        Re-enter only fixed choices about one completed repair. No passport data
        is copied. This submission goes to the operator’s Firestore collection;
        it is not added to the curated evidence catalog.
      </p>
      <fieldset className="journal-form" disabled={busy || attempted}>
        <legend className="sr-only">Contribution choices</legend>
        <label>
          Category
          <select
            value={data.deviceCategory}
            onChange={(e) => change("deviceCategory", e.target.value)}
          >
            {deviceCategories.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Reported symptom
          <select
            value={data.reportedSymptom}
            onChange={(e) => change("reportedSymptom", e.target.value)}
          >
            {symptomOptions.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          External observation
          <select
            value={data.externalObservation}
            onChange={(e) => change("externalObservation", e.target.value)}
          >
            {observationOptions.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Reported outcome
          <select
            value={data.outcome}
            onChange={(e) => change("outcome", e.target.value)}
          >
            {contributionOutcomes.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button
          className="button secondary"
          type="button"
          onClick={() => {
            setDocumentId(crypto.randomUUID());
            setApproval(null);
          }}
        >
          Prepare contribution for review
        </button>
      </fieldset>
      {request && (
        <>
          <details className="payload-preview" open>
            <summary>Exact document path & data</summary>
            <pre tabIndex={0}>{outbound}</pre>
          </details>
          <p className="small muted">
            A new random receipt ID is independent of your repair. No
            timestamps, device names, brands, photos, notes, location or local
            repair IDs are included. Google still receives network and App Check
            metadata. There is no account or self-service withdrawal; retain the
            receipt ID for the operator.
          </p>
          <label className="approval">
            <input
              type="checkbox"
              disabled={busy || attempted}
              checked={approval === outbound}
              onChange={(e) => setApproval(e.target.checked ? outbound : null)}
            />
            <span>
              I reviewed this contribution, confirm it describes an actual
              repair attempt, approve this one upload and release these
              fixed-choice values under{" "}
              <a
                href="https://creativecommons.org/publicdomain/zero/1.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC0 1.0
              </a>{" "}
              for reuse.
            </span>
          </label>
          <button
            className="button"
            disabled={busy || attempted || approval !== outbound}
            onClick={submit}
          >
            {busy ? "Submitting…" : "Submit approved contribution"}
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() =>
              downloadFile(
                new Blob(
                  [
                    JSON.stringify(
                      { request, status: message || "Not submitted" },
                      null,
                      2,
                    ),
                  ],
                  { type: "application/json" },
                ),
                "fieldfold-contribution-receipt.json",
              )
            }
          >
            Download receipt & status
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
