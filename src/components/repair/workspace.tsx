"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  Check,
  Download,
  Save,
  LockKeyhole,
  Plus,
  Pencil,
} from "lucide-react";
import { AppLink } from "@/components/layout/app-link";
import {
  detailSchema,
  observationSchema,
  outcomeLabels,
  repairCode,
  type Observation,
  type Passport,
  type RepairDetails,
  type StoredPhoto,
} from "@/schemas/passport";
import {
  readRepair,
  storageMessage,
  updateRepair,
} from "@/lib/repair/repository";
import {
  downloadFile,
  exportPassport,
  passportText,
} from "@/lib/repair/export";
import { prepareLocalImage } from "@/lib/ai/image";
import { DetailFields, SafetyNote, useUnsavedGuard } from "./shared";
import { LocalAssistant } from "./local-assistant";
import { OrdsExport } from "./ords-export";
import { ContributionPanel } from "./contribution";

function ObservationRow({
  observation,
  disabled,
  onSave,
}: {
  observation: Observation;
  disabled: boolean;
  onSave: (o: Observation) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(observation.text);
  const [kind, setKind] = useState(observation.kind);
  useUnsavedGuard(
    editing && (text !== observation.text || kind !== observation.kind),
  );
  return (
    <article className="observation-row">
      <div className="observation-meta">
        <span className={`evidence-tag ${observation.kind}`}>
          {observation.kind === "reported"
            ? "User reported"
            : observation.kind === "observed"
              ? "Direct observation"
              : "Hypothesis"}
        </span>
        <span className="small muted">
          {observation.origin === "ai" ? "AI-origin · " : ""}
          {observation.reviewed ? "User reviewed" : "Unverified"}
        </span>
      </div>
      {editing ? (
        <>
          <label className="sr-only" htmlFor={`edit-${observation.id}`}>
            Edit observation
          </label>
          <textarea
            id={`edit-${observation.id}`}
            maxLength={2000}
            value={text}
            disabled={disabled}
            onChange={(e) => setText(e.target.value)}
          />
          <label className="small">
            How do you know this?
            <select
              value={kind}
              disabled={disabled}
              onChange={(e) => setKind(e.target.value as Observation["kind"])}
            >
              <option value="reported">Reported by a user</option>
              <option value="observed">I directly observed it</option>
              <option value="hypothesis">Still a hypothesis</option>
            </select>
          </label>
          <div className="inline-actions">
            <button
              type="button"
              className="text-button"
              disabled={disabled || !text.trim()}
              onClick={async () => {
                if (
                  await onSave({ ...observation, text, kind, reviewed: true })
                )
                  setEditing(false);
              }}
            >
              Save reviewed observation
            </button>
            <button
              type="button"
              className="text-button"
              disabled={disabled}
              onClick={() => {
                setEditing(false);
                setText(observation.text);
                setKind(observation.kind);
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          <p>{observation.text}</p>
          <button
            type="button"
            className="text-button"
            disabled={disabled}
            onClick={() => setEditing(true)}
          >
            <Pencil size={13} />{" "}
            {observation.reviewed ? "Edit" : "Review & correct"}
          </button>
        </>
      )}
    </article>
  );
}
export function RepairWorkspace() {
  const [repair, setRepair] = useState<Passport | null>(null);
  const [details, setDetails] = useState<RepairDetails | null>(null);
  const [photo, setPhoto] = useState<StoredPhoto | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [observation, setObservation] = useState("");
  const [kind, setKind] = useState<Observation["kind"]>("observed");
  const [action, setAction] = useState("");
  const [attemptResult, setAttemptResult] = useState("");
  const [outcome, setOutcome] = useState<Passport["outcome"]>("active");
  const [outcomeNotes, setOutcomeNotes] = useState("");
  const [includeNotes, setIncludeNotes] = useState(false);
  const [includePhoto, setIncludePhoto] = useState(false);
  const lock = useRef(false);
  const dirty = Boolean(
    repair &&
    details &&
    JSON.stringify(repair.details) !== JSON.stringify(details),
  );
  const outcomeDirty = Boolean(
    repair &&
    (outcome !== repair.outcome || outcomeNotes !== repair.outcomeNotes),
  );
  useUnsavedGuard(
    dirty ||
      outcomeDirty ||
      assistantBusy ||
      Boolean(observation || action || attemptResult),
  );
  useEffect(() => {
    let active = true;
    const id = window.location.hash.slice(1);
    readRepair(id)
      .then(({ repair: r, photo: image }) => {
        if (!active) return;
        setRepair(r);
        setDetails(r.details);
        setPhoto(image);
        setOutcome(r.outcome);
        setOutcomeNotes(r.outcomeNotes);
      })
      .catch((e) => {
        if (active) setError(storageMessage(e));
      });
    return () => {
      active = false;
    };
  }, []);
  async function commit(
    mutate: (r: Passport) => Passport,
    event: { kind: Passport["timeline"][number]["kind"]; detail: string },
    image?: StoredPhoto | null,
  ) {
    if (!repair || lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const next = await updateRepair(
        repair.id,
        repair.revision,
        mutate,
        event,
        image,
      );
      setRepair(next);
      if (image !== undefined) setPhoto(image);
      setMessage("Saved on this device.");
      return true;
    } catch (e) {
      setError(storageMessage(e));
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function saveDetails(event: React.FormEvent) {
    event.preventDefault();
    const parsed = detailSchema.safeParse(details);
    if (!parsed.success) {
      setError("Check the repair name and field lengths before saving.");
      return;
    }
    if (
      await commit((r) => ({ ...r, details: parsed.data }), {
        kind: "details",
        detail: "Device details and private notes updated.",
      })
    )
      setDetails(parsed.data);
  }
  async function attach(file?: File) {
    if (!file || !repair || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const prepared = await prepareLocalImage(file);
      const image = { repairId: repair.id, original: file, prepared };
      lock.current = false;
      await commit(
        (r) => r,
        { kind: "photo", detail: "Device photograph saved locally." },
        image,
      );
    } catch {
      setError(
        "Could not prepare this photograph. Choose a valid JPEG/PNG up to 5 MB.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function applySuggestion(
    suggestion: NonNullable<Passport["suggestion"]>,
  ) {
    const items = [
      ...suggestion.summary.reportedSymptoms.map(
        (text) => `AI-organized reported symptom: ${text}`,
      ),
      ...suggestion.summary.observations,
      ...suggestion.summary.unknownInformation.map(
        (text) => `Missing information: ${text}`,
      ),
    ];
    return commit(
      (r) => ({
        ...r,
        suggestion,
        observations: [
          ...r.observations,
          ...items
            .filter(
              (text) =>
                !r.observations.some(
                  (o) => o.origin === "ai" && o.text === text,
                ),
            )
            .map((text) => ({
              id: crypto.randomUUID(),
              text,
              kind: "hypothesis" as const,
              origin: "ai" as const,
              reviewed: false,
              at: suggestion.at,
            })),
        ],
      }),
      {
        kind: "ai",
        detail:
          "Local AI draft saved; new entries remain unverified hypotheses.",
      },
    );
  }
  if (!repair || !details)
    return (
      <section className="panel">
        <h1>Repair workspace</h1>
        {error ? (
          <>
            <p className="notice warning" role="alert">
              {error}
            </p>
            <AppLink className="text-link" href="/repairs">
              Back to your repair library
            </AppLink>
          </>
        ) : (
          <p role="status">Opening your private repair passport…</p>
        )}
      </section>
    );
  const disabled = busy || dirty || assistantBusy;
  return (
    <>
      <div className="workspace-heading">
        <AppLink href="/repairs" className="text-link">
          <BookOpen size={14} /> Repair library
        </AppLink>
        <div className="page-heading">
          <div>
            <p className="eyebrow">
              REPAIR PASSPORT{" "}
              <span className="mono">/ {repairCode(repair.id)}</span>
            </p>
            <h1>{repair.details.title}</h1>
            <p className="page-intro">
              Started {new Date(repair.createdAt).toLocaleDateString()} ·{" "}
              {repair.details.category}
            </p>
          </div>
          <span className={`pill outcome-${repair.outcome}`}>
            {outcomeLabels[repair.outcome]}
          </span>
        </div>
      </div>
      {error && (
        <div className="notice warning" role="alert">
          {error}
          <button
            className="text-button"
            onClick={() => window.location.reload()}
          >
            Reload saved version
          </button>
        </div>
      )}
      <div className="workspace-savebar">
        <span>
          <LockKeyhole size={15} /> Private repair · this browser only
        </span>
        <span role="status">
          {busy || assistantBusy
            ? "Working…"
            : dirty
              ? "Unsaved details — save before other changes"
              : message || "Saved locally"}
        </span>
      </div>
      <div className="workspace-grid">
        <div className="workspace-main">
          <section className="panel">
            <div className="panel-header">
              <h2>Device & reported symptoms</h2>
              <span className="mono small muted">USER RECORD</span>
            </div>
            <form onSubmit={saveDetails}>
              <DetailFields
                value={details}
                onChange={setDetails}
                disabled={busy || assistantBusy}
              />
              <div className="run-bar">
                <span className="small muted">
                  Corrections stay in your local passport.
                </span>
                <div className="inline-actions">
                  <button
                    type="button"
                    className="text-button"
                    disabled={busy || assistantBusy || !dirty}
                    onClick={() => setDetails(repair.details)}
                  >
                    Discard edits
                  </button>
                  <button
                    className="button"
                    disabled={busy || assistantBusy || !dirty}
                  >
                    <Save size={16} /> Save details
                  </button>
                </div>
              </div>
            </form>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Observation journal</h2>
              <span className="mono small muted">FACTS & HYPOTHESES</span>
            </div>
            <p className="muted small">
              Keep what you saw separate from what someone reported and what you
              suspect. AI-origin entries retain their provenance after review.
            </p>
            {repair.observations.map((o) => (
              <ObservationRow
                key={`${o.id}:${o.reviewed}:${o.text}:${o.kind}`}
                observation={o}
                disabled={disabled}
                onSave={(next) =>
                  commit(
                    (r) => ({
                      ...r,
                      observations: r.observations.map((item) =>
                        item.id === next.id
                          ? observationSchema.parse(next)
                          : item,
                      ),
                    }),
                    {
                      kind: "observation",
                      detail:
                        "An observation was reviewed or corrected by the user.",
                    },
                  )
                }
              />
            ))}
            <form
              className="journal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const entry = observationSchema.safeParse({
                  id: crypto.randomUUID(),
                  text: observation,
                  kind,
                  origin: "manual",
                  reviewed: true,
                  at: new Date().toISOString(),
                });
                if (!entry.success) return;
                if (
                  await commit(
                    (r) => ({
                      ...r,
                      observations: [...r.observations, entry.data],
                    }),
                    {
                      kind: "observation",
                      detail: `User added a ${kind === "observed" ? "direct observation" : kind === "reported" ? "reported symptom" : "hypothesis"}.`,
                    },
                  )
                )
                  setObservation("");
              }}
            >
              <label htmlFor="new-observation">
                Add an observation
                <textarea
                  id="new-observation"
                  disabled={disabled}
                  maxLength={2000}
                  rows={2}
                  value={observation}
                  onChange={(e) => setObservation(e.target.value)}
                  placeholder="Describe one thing you noticed…"
                />
              </label>
              <div className="form-pair">
                <label htmlFor="observation-kind">
                  Evidence type
                  <select
                    id="observation-kind"
                    disabled={disabled}
                    value={kind}
                    onChange={(e) =>
                      setKind(e.target.value as Observation["kind"])
                    }
                  >
                    <option value="observed">I directly observed it</option>
                    <option value="reported">Someone reported it</option>
                    <option value="hypothesis">
                      A hypothesis to investigate
                    </option>
                  </select>
                </label>
                <button
                  className="button secondary"
                  disabled={disabled || !observation.trim()}
                >
                  <Plus size={16} /> Add observation
                </button>
              </div>
            </form>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>Inspection checklist</h2>
              <span className="small muted">
                {repair.checks.filter((c) => c.done).length} /{" "}
                {repair.checks.length} recorded
              </span>
            </div>
            <p className="muted small">
              Generic, non-hazardous observations. Completion does not establish
              that a device is safe.
            </p>
            <div className="inspection-list">
              {repair.checks.map((check) => (
                <label key={check.id}>
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={check.done}
                    onChange={() => {
                      void commit(
                        (r) => ({
                          ...r,
                          checks: r.checks.map((c) =>
                            c.id === check.id ? { ...c, done: !c.done } : c,
                          ),
                        }),
                        {
                          kind: "check",
                          detail: check.done
                            ? "An inspection check was reopened."
                            : "An inspection check was marked recorded.",
                        },
                      );
                    }}
                  />
                  <span>{check.text}</span>
                </label>
              ))}
            </div>
          </section>
          <section className="panel">
            <h2>Repair attempts</h2>
            <p className="muted small">
              Document what was already done and what happened. These are your
              records, not instructions from FieldFold.
            </p>
            {repair.attempts.map((a) => (
              <article className="attempt" key={a.id}>
                <time className="mono small muted">
                  {new Date(a.at).toLocaleString()}
                </time>
                <h3>Recorded action</h3>
                <p>{a.action}</p>
                <h3>Observed result</h3>
                <p>{a.result}</p>
              </article>
            ))}
            <form
              className="journal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (
                  await commit(
                    (r) => ({
                      ...r,
                      attempts: [
                        ...r.attempts,
                        {
                          id: crypto.randomUUID(),
                          at: new Date().toISOString(),
                          action: action.trim(),
                          result: attemptResult.trim(),
                        },
                      ],
                    }),
                    {
                      kind: "attempt",
                      detail:
                        "A repair attempt and its observed result were recorded.",
                    },
                  )
                ) {
                  setAction("");
                  setAttemptResult("");
                }
              }}
            >
              <label htmlFor="attempt-action">
                What was done?
                <textarea
                  id="attempt-action"
                  maxLength={2000}
                  required
                  disabled={disabled}
                  rows={2}
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                />
              </label>
              <label htmlFor="attempt-result">
                What happened?
                <textarea
                  id="attempt-result"
                  maxLength={2000}
                  required
                  disabled={disabled}
                  rows={2}
                  value={attemptResult}
                  onChange={(e) => setAttemptResult(e.target.value)}
                />
              </label>
              <button
                className="button secondary"
                disabled={disabled || !action.trim() || !attemptResult.trim()}
              >
                <Plus size={16} /> Record attempt
              </button>
            </form>
          </section>
          <section className="panel">
            <h2>Repair outcome</h2>
            <p className="muted small">
              Your reported outcome, not an AI diagnosis or safety
              certification. You can reopen a finished repair.
            </p>
            <form
              className="journal-form"
              onSubmit={async (e) => {
                e.preventDefault();
                await commit((r) => ({ ...r, outcome, outcomeNotes }), {
                  kind: "outcome",
                  detail: `User reported outcome: ${outcomeLabels[outcome]}.`,
                });
              }}
            >
              <label htmlFor="repair-outcome">
                Status
                <select
                  id="repair-outcome"
                  value={outcome}
                  disabled={disabled}
                  onChange={(e) =>
                    setOutcome(e.target.value as Passport["outcome"])
                  }
                >
                  {Object.entries(outcomeLabels).map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label htmlFor="outcome-notes">
                What did you learn?
                <textarea
                  id="outcome-notes"
                  rows={3}
                  maxLength={2000}
                  value={outcomeNotes}
                  disabled={disabled}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                />
              </label>
              <button className="button" disabled={disabled || !outcomeDirty}>
                <Check size={16} /> Save outcome
              </button>
            </form>
          </section>
        </div>
        <aside className="workspace-aside">
          <section className="panel photo-panel">
            <div className="panel-header">
              <h2>The device</h2>
              <Camera size={18} />
            </div>
            {photo ? (
              <>
                <Image
                  unoptimized
                  width={photo.prepared.width}
                  height={photo.prepared.height}
                  className="repair-photo"
                  src={`data:image/jpeg;base64,${photo.prepared.data}`}
                  alt={`Local photograph of ${repair.details.title}`}
                />
                <div className="inline-actions">
                  <button
                    className="text-button"
                    disabled={busy || assistantBusy}
                    onClick={() =>
                      downloadFile(
                        photo.original,
                        `${repairCode(repair.id)}-original.${photo.original.type === "image/png" ? "png" : "jpg"}`,
                      )
                    }
                  >
                    <Download size={14} /> Original
                  </button>
                  <button
                    className="text-button"
                    disabled={disabled}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Remove this repair’s stored photograph? Export the original first if you need it.",
                        )
                      )
                        void commit(
                          (r) => r,
                          {
                            kind: "photo",
                            detail: "Device photograph removed.",
                          },
                          null,
                        );
                    }}
                  >
                    Remove photo
                  </button>
                </div>
              </>
            ) : (
              <div className="photo-placeholder">
                <Camera size={30} />
                <span>No photograph attached</span>
              </div>
            )}
            <label className="photo-input" htmlFor="workspace-photo">
              {photo ? "Replace" : "Attach"} local photograph
              <input
                id="workspace-photo"
                disabled={disabled}
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => {
                  void attach(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="small muted">
              Original retained locally. AI sees a resized copy, only on-device.
            </p>
          </section>
          <LocalAssistant
            key={`${repair.id}:${photo ? (repair.timeline.filter((e) => e.kind === "photo").at(-1)?.id ?? "initial-photo") : "text"}`}
            repair={repair}
            photo={photo}
            disabled={disabled}
            onSuggestion={applySuggestion}
            onBusyChange={setAssistantBusy}
          />
          <SafetyNote />
          <section className="panel">
            <h2>Learn from historical reports</h2>
            <p className="small muted">
              Search a small public repair collection offline. Choose what to
              compare; no notes or photographs are copied.
            </p>
            <AppLink href="/evidence" className="button secondary">
              Explore historical evidence
            </AppLink>
          </section>
          <OrdsExport repair={repair} disabled={disabled || outcomeDirty} />
          <ContributionPanel />
          <section className="panel">
            <h2>Keep a copy</h2>
            <p className="muted small">
              Exports may contain identifying details. They stay downloads on
              your device; nothing is published.
            </p>
            <label className="export-choice">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
              />{" "}
              Include the private-notes field
            </label>
            <label className="export-choice">
              <input
                type="checkbox"
                checked={includePhoto}
                disabled={!photo}
                onChange={(e) => setIncludePhoto(e.target.checked)}
              />{" "}
              Include resized photograph in JSON
            </label>
            <div className="export-buttons">
              <button
                className="button secondary"
                disabled={disabled || outcomeDirty}
                onClick={() =>
                  downloadFile(
                    new Blob(
                      [
                        JSON.stringify(
                          exportPassport(repair, photo, {
                            includePrivateNotes: includeNotes,
                            includePhoto,
                          }),
                          null,
                          2,
                        ),
                      ],
                      { type: "application/json" },
                    ),
                    `${repairCode(repair.id)}.json`,
                  )
                }
              >
                <Download size={14} /> JSON
              </button>
              <button
                className="button secondary"
                disabled={disabled || outcomeDirty}
                onClick={() =>
                  downloadFile(
                    new Blob([passportText(repair, includeNotes)], {
                      type: "text/plain;charset=utf-8",
                    }),
                    `${repairCode(repair.id)}.txt`,
                  )
                }
              >
                <Download size={14} /> Readable text
              </button>
            </div>
            <p className="small muted">
              Exports contain saved entries. Save pending details/outcomes
              first. Other fields and AI drafts may contain sensitive
              information even when private notes are omitted.
            </p>
          </section>
          <section className="panel timeline-panel">
            <div className="panel-header">
              <h2>Repair timeline</h2>
              <span className="mono small muted">LOCAL RECORD</span>
            </div>
            <ol className="repair-timeline">
              {[...repair.timeline].reverse().map((event) => (
                <li key={event.id}>
                  <time className="mono small muted" dateTime={event.at}>
                    {new Date(event.at).toLocaleString()}
                  </time>
                  <p>{event.detail}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
}
