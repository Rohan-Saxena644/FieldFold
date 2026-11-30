"use client";
import { useState } from "react";
import { Cpu, RefreshCw, Download, Play } from "lucide-react";
import { checkDevice } from "@/lib/ai/device";
import { inferenceService } from "@/lib/ai/service";
import { safeError } from "@/lib/ai/errors";
import { saveTrace } from "@/lib/storage/db";
import type { Passport, StoredPhoto } from "@/schemas/passport";
import { useUnsavedGuard } from "./shared";
import type { ModelCapability } from "@/types/inference";

export function LocalAssistant({
  repair,
  photo,
  disabled,
  onSuggestion,
  onBusyChange,
}: {
  repair: Passport;
  photo: StoredPhoto | null;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onSuggestion: (
    suggestion: NonNullable<Passport["suggestion"]>,
  ) => Promise<boolean>;
}) {
  const [capability, setCapability] = useState<ModelCapability | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [generated, setGenerated] = useState<NonNullable<
    Passport["suggestion"]
  > | null>(null);
  useUnsavedGuard(Boolean(generated));
  const input = JSON.stringify({
    category: repair.details.category,
    reportedSymptoms: repair.details.symptoms,
    privateNotes: repair.details.privateNotes,
  });
  const tooLong = input.length > 2000;
  function setRunning(value: boolean) {
    setBusy(value);
    onBusyChange(value);
  }
  async function readiness(initialize: boolean) {
    setRunning(true);
    setMessage("");
    try {
      const state = initialize
        ? await inferenceService.initialize(Boolean(photo), (progress) =>
            setMessage(
              `Chrome reports ${Math.round(progress * 100)}% downloaded.`,
            ),
          )
        : await checkDevice(Boolean(photo));
      setCapability(state);
      setMessage(state.message);
    } catch (e) {
      setMessage(safeError(e).message);
    } finally {
      setRunning(false);
    }
  }
  async function run() {
    setRunning(true);
    setMessage("");
    try {
      const result = await inferenceService.run({
        policy: "local",
        task: "repair-passport",
        privacy: "private",
        text: input,
        ...(photo ? { image: photo.prepared } : {}),
      });
      let traceSaved = true;
      try {
        await saveTrace(result.trace);
      } catch {
        traceSaved = false;
      }
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }
      // Fail closed if the SDK ever contradicts the strict local policy.
      if (result.trace.source === "cloud") {
        setMessage(
          "Unexpected inference source. This response was not applied. Stop and inspect the Inference Lab.",
        );
        return;
      }
      const draft = {
        summary: result.data,
        source: result.trace.source,
        durationMs: result.trace.inferenceDurationMs ?? result.trace.durationMs,
        at: new Date().toISOString(),
      };
      setGenerated(draft);
      setMessage(
        `Generated a draft. Source: ${result.trace.source}; SDK call: ${draft.durationMs} ms. Review before saving.${traceSaved ? "" : " Trace could not be saved."}`,
      );
    } catch (e) {
      setMessage(safeError(e).message);
    } finally {
      setRunning(false);
    }
  }
  const suggestion = generated ?? repair.suggestion;
  return (
    <section className="panel local-assistant">
      <div className="panel-header">
        <h2>
          <Cpu size={18} /> Local understanding
        </h2>
        <span className="state-tag">ONLY_ON_DEVICE</span>
      </div>
      <p className="small muted">
        Optional. Analyze saved symptoms, private notes and the attached
        photograph with Gemini Nano. No cloud fallback. Manual work remains
        available.
      </p>
      <div className="assistant-controls">
        <button
          type="button"
          className="button secondary"
          disabled={disabled || busy}
          onClick={() => readiness(false)}
        >
          <RefreshCw size={14} /> Check {photo ? "image" : "text"} readiness
        </button>
        <button
          type="button"
          className="button secondary"
          disabled={
            disabled ||
            busy ||
            !capability ||
            ["unsupported", "unavailable", "failed"].includes(capability.state)
          }
          onClick={() => readiness(true)}
        >
          <Download size={14} /> Initialize model
        </button>
        <button
          type="button"
          className="button"
          disabled={
            disabled || busy || tooLong || capability?.state !== "ready"
          }
          onClick={run}
        >
          <Play size={14} /> {busy ? "Working…" : "Analyze locally"}
        </button>
      </div>
      <p className="small muted">
        Initialize may download a large model through Chrome. Text payload:{" "}
        {input.length}/2000 characters.
        {tooLong
          ? " Shorten saved symptoms/notes to run AI; the complete record can still be kept manually."
          : ""}
      </p>
      {message && (
        <p className="assistant-message" role="status">
          {message}
        </p>
      )}
      {suggestion && (
        <div className="ai-draft">
          <span className="eyebrow">AI DRAFT · NOT VERIFIED FACTS</span>
          <p>
            <strong>Suggested category:</strong>{" "}
            {suggestion.summary.deviceCategory}
          </p>
          {(
            [
              ["Reported symptoms", suggestion.summary.reportedSymptoms],
              [
                "Possible visible observations",
                suggestion.summary.observations,
              ],
              ["Unknown information", suggestion.summary.unknownInformation],
              ["Suggested safe checks", suggestion.summary.suggestedChecks],
            ] as const
          ).map(([label, items]) => (
            <div key={label}>
              <h3>{label}</h3>
              {items.length ? (
                <ul>
                  {items.map((text, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">None returned.</p>
              )}
            </div>
          ))}
          <p className="small muted">
            Source: {suggestion.source} · {suggestion.durationMs} ms. Applying
            keeps entries labeled as unverified AI hypotheses; your existing
            observations are preserved. It does not overwrite device details or
            mark checks complete.
          </p>
          <button
            type="button"
            className="button secondary"
            disabled={disabled || busy}
            onClick={async () => {
              setRunning(true);
              try {
                if (await onSuggestion(suggestion)) setGenerated(null);
              } finally {
                setRunning(false);
              }
            }}
          >
            Add as unverified observations
          </button>
        </div>
      )}
    </section>
  );
}
