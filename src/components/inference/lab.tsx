"use client";

import { useEffect, useRef, useState } from "react";
import { AppLink as Link } from "@/components/layout/app-link";
import {
  Activity,
  Check,
  Cloud,
  Cpu,
  Download,
  FileImage,
  FlaskConical,
  LoaderCircle,
  LockKeyhole,
  Play,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { inferenceService } from "@/lib/ai/service";
import { checkDevice } from "@/lib/ai/device";
import { prepareLocalImage, type LocalImage } from "@/lib/ai/image";
import { safeError } from "@/lib/ai/errors";
import { setupStatus } from "@/lib/firebase/config";
import {
  observationOptions,
  samplePublicInput,
  serializeCloudPayload,
  symptomOptions,
  type PublicInput,
} from "@/lib/privacy/payload";
import { deviceCategories } from "@/schemas/repair";
import {
  clearLabData,
  readLocalState,
  savePolicy,
  saveTrace,
} from "@/lib/storage/db";
import type {
  ExecutionTrace,
  InferencePolicy,
  InferenceResult,
  ModelCapability,
} from "@/types/inference";

const sample =
  "A mechanical keyboard has an intermittent spacebar. Other keys work normally. No visible external damage.";
const policyDetails = {
  local: {
    title: "Local only",
    code: "ONLY_ON_DEVICE",
    description:
      "Private text and images stay on this device. No cloud fallback.",
    icon: Cpu,
  },
  hybrid: {
    title: "Hybrid",
    code: "PREFER_ON_DEVICE",
    description:
      "Approved public fields prefer local processing. Firebase may fall back to cloud.",
    icon: Activity,
  },
  cloud: {
    title: "Cloud only",
    code: "ONLY_IN_CLOUD",
    description:
      "Only the reviewed, approved fields go to cloud Gemini. Requires connectivity.",
    icon: Cloud,
  },
};
const initialCapability: ModelCapability = {
  state: "unchecked",
  modality: "text",
  message:
    "Check browser support and model availability. Checking does not start a download.",
};

export function InferenceLab() {
  const [policy, setPolicy] = useState<InferencePolicy>("local");
  const [text, setText] = useState(sample);
  const [publicInput, setPublicInput] =
    useState<PublicInput>(samplePublicInput);
  const [approval, setApproval] = useState<string | null>(null);
  const [localImage, setLocalImage] = useState<LocalImage | null>(null);
  const [capability, setCapability] =
    useState<ModelCapability>(initialCapability);
  const [busy, setBusy] = useState<
    "checking" | "initializing" | "image" | "running" | "clearing" | null
  >(null);
  const [result, setResult] = useState<InferenceResult | null>(null);
  const [traces, setTraces] = useState<ExecutionTrace[]>([]);
  const [notice, setNotice] = useState("");
  const [storageReady, setStorageReady] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const lock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const config = setupStatus();
  const outbound = serializeCloudPayload(publicInput);
  const privateMode = policy === "local";

  useEffect(() => {
    let active = true;
    readLocalState()
      .then((state) => {
        if (active) {
          setPolicy(state.policy);
          setTraces(state.traces);
        }
      })
      .catch(() => {
        if (active)
          setNotice(
            "Browser storage is unavailable. This session still works, but preferences and traces will not persist.",
          );
      })
      .finally(() => {
        if (active) setStorageReady(true);
      });
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      active = false;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  function choosePolicy(next: InferencePolicy) {
    setPolicy(next);
    setApproval(null);
    setResult(null);
    setCapability(initialCapability);
    savePolicy(next).catch(() =>
      setNotice(
        "Policy changed for this session; browser storage could not save it.",
      ),
    );
  }
  function updatePublic<K extends keyof PublicInput>(
    field: K,
    value: PublicInput[K],
  ) {
    setPublicInput((current) => ({ ...current, [field]: value }));
    setApproval(null);
    setResult(null);
  }
  async function readiness(initialize: boolean) {
    if (lock.current) return;
    lock.current = true;
    setNotice("");
    setBusy(initialize ? "initializing" : "checking");
    try {
      if (initialize) {
        const ready = await inferenceService.initialize(
          privateMode && Boolean(localImage),
          (progress) =>
            setCapability({
              state: "downloading",
              modality: privateMode && localImage ? "image" : "text",
              message: "Chrome is downloading the model. Keep this tab open.",
              progress,
            }),
        );
        setCapability(ready);
      } else
        setCapability(await checkDevice(privateMode && Boolean(localImage)));
    } catch (error) {
      setCapability({
        state: "failed",
        modality: privateMode && localImage ? "image" : "text",
        message: safeError(error).message,
      });
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }
  async function selectImage(file: File | undefined) {
    if (!file || lock.current) return;
    lock.current = true;
    setBusy("image");
    setNotice("");
    setLocalImage(null);
    setCapability(initialCapability);
    setResult(null);
    try {
      setLocalImage(await prepareLocalImage(file));
    } catch (error) {
      setNotice(safeError(error).message);
    } finally {
      lock.current = false;
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  }
  async function run() {
    if (lock.current) return;
    lock.current = true;
    setBusy("running");
    setNotice("");
    setResult(null);
    const approvedSnapshot = approval;
    setApproval(null); // Approval is consumed by one attempt, including a failed attempt.
    try {
      const next = await inferenceService.run(
        privateMode
          ? {
              policy: "local",
              privacy: "private",
              text,
              ...(localImage ? { image: localImage } : {}),
            }
          : {
              policy,
              privacy: "approved-public",
              input: publicInput,
              approval: approvedSnapshot ?? "",
            },
      );
      setResult(next);
      setTraces((current) => [next.trace, ...current].slice(0, 30));
      try {
        await saveTrace(next.trace);
      } catch {
        setNotice(
          "Request finished, but its sanitized trace could not be saved to browser storage.",
        );
      }
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }
  function exportNotes() {
    const url = URL.createObjectURL(
      new Blob(
        [
          `FieldFold — manual observation draft\nUnverified user notes; not an AI result.\n\n${text}\n`,
        ],
        { type: "text/plain" },
      ),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fieldfold-manual-notes.txt";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function clear() {
    if (lock.current) return;
    lock.current = true;
    setBusy("clearing");
    try {
      await clearLabData();
      setTraces([]);
      setResult(null);
      setPolicy("local");
      setApproval(null);
      setText(sample);
      setPublicInput(samplePublicInput);
      setLocalImage(null);
      setCapability(initialCapability);
      setNotice(
        "Lab preferences, traces and test input were cleared. Repair passports and photographs were kept. Chrome manages its model files separately.",
      );
    } catch {
      setNotice(
        "Local data could not be cleared. Use your browser’s site-data settings for this origin.",
      );
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }
  const disabled = Boolean(busy) || !storageReady;
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">THE TOOLS, UNDER THE LENS</p>
          <h1>
            Inference Lab<span className="heading-dot">.</span>
          </h1>
          <p className="page-intro">
            One observation. Three pathways. A trace you can inspect.
          </p>
        </div>
        <span className="pill">
          <FlaskConical size={14} /> Live test bench
        </span>
      </div>
      {(!config.firebase || !config.model || !config.appCheck) && (
        <div className="notice warning">
          <ShieldCheck size={20} />
          <div>
            <strong>Setup required</strong>
            <p>
              {!config.firebase
                ? "Firebase web configuration is missing. "
                : ""}
              {!config.model ? "Choose a cloud model. " : ""}
              {!config.appCheck
                ? "App Check configuration is missing for cloud-eligible requests. "
                : ""}
              <Link href="/privacy">View setup instructions</Link>. Readiness
              checks and manual notes work without credentials.
            </p>
          </div>
        </div>
      )}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      <section className="readiness panel" aria-labelledby="readiness-title">
        <div className="readiness-icon">
          <Cpu size={28} />
        </div>
        <div className="readiness-copy">
          <div className="inline-heading">
            <h2 id="readiness-title">Device readiness</h2>
            <span
              className={`state-tag ${capability.state === "ready" ? "ready" : ""}`}
            >
              {busy === "initializing" && capability.state !== "downloading"
                ? "Initializing"
                : capability.state}
            </span>
          </div>
          <p aria-live="polite">{capability.message}</p>
          <span className="mono small muted">
            {privateMode && localImage ? "TEXT + IMAGE" : "TEXT"} ·{" "}
            {online === null
              ? "NETWORK UNCHECKED"
              : online
                ? "BROWSER ONLINE"
                : "BROWSER OFFLINE"}
          </span>
          {capability.progress !== undefined && (
            <progress
              aria-label="Model download progress"
              value={capability.progress}
              max={1}
            />
          )}
        </div>
        <div className="readiness-actions">
          <button
            className="button secondary"
            disabled={disabled}
            onClick={() => readiness(false)}
          >
            <RefreshCw size={15} /> Check readiness
          </button>
          <button
            className="button"
            disabled={
              disabled ||
              ["unchecked", "unsupported", "unavailable", "failed"].includes(
                capability.state,
              )
            }
            onClick={() => readiness(true)}
          >
            <Download size={15} /> Initialize device model
          </button>
          <span className="small muted">
            May download a large model. Explicit opt-in.
          </span>
        </div>
      </section>
      <div className="lab-grid">
        <div className="lab-input">
          <section className="panel">
            <div className="panel-header">
              <h2>Inference policy</h2>
              <span className="mono small muted">ROUTING</span>
            </div>
            <fieldset disabled={disabled} className="policy-options">
              <legend className="sr-only">Choose inference policy</legend>
              {(Object.keys(policyDetails) as InferencePolicy[]).map((key) => {
                const { icon: Icon, title } = policyDetails[key];
                return (
                  <label
                    className={`policy-option ${policy === key ? "selected" : ""}`}
                    key={key}
                  >
                    <input
                      type="radio"
                      name="policy"
                      value={key}
                      checked={policy === key}
                      onChange={() => choosePolicy(key)}
                    />
                    <Icon size={20} />
                    <span>{title}</span>
                    {policy === key && <Check size={14} />}
                  </label>
                );
              })}
            </fieldset>
            <div
              className={`policy-explanation ${!privateMode ? "cloud-tone" : ""}`}
            >
              <LockKeyhole size={17} />
              <p>{policyDetails[policy].description}</p>
            </div>
          </section>
          <section className="panel">
            <div className="panel-header">
              <h2>
                {privateMode
                  ? "Local observations"
                  : "Approved public description"}
              </h2>
              <span className="mono small muted">
                {privateMode ? "PRIVATE INPUT" : "ALLOWLISTED INPUT"}
              </span>
            </div>
            {privateMode ? (
              <>
                <label htmlFor="local-notes">What have you noticed?</label>
                <textarea
                  id="local-notes"
                  value={text}
                  maxLength={2000}
                  rows={5}
                  disabled={disabled}
                  onChange={(event) => {
                    setText(event.target.value);
                    setResult(null);
                  }}
                />
                <div className="input-caption">
                  <span>Editable sample · kept in memory only</span>
                  <span className="mono">{text.length}/2000</span>
                </div>
                <div className="image-zone">
                  <FileImage size={24} />
                  <div>
                    <label htmlFor="local-image">Image smoke test</label>
                    <p>
                      JPEG or PNG · up to 5 MB · local only
                      <br />
                      Resized on this device; metadata is discarded.
                    </p>
                    <input
                      id="local-image"
                      ref={fileInput}
                      type="file"
                      accept="image/jpeg,image/png"
                      disabled={disabled}
                      onChange={(event) => selectImage(event.target.files?.[0])}
                    />
                  </div>
                </div>
                {localImage && (
                  <div className="local-image">
                    <span>
                      <Check size={15} /> Image prepared locally ·{" "}
                      {localImage.width} × {localImage.height}. Check and
                      initialize image readiness.
                    </span>
                    <button
                      className="text-button"
                      disabled={disabled}
                      onClick={() => {
                        setLocalImage(null);
                        setCapability(initialCapability);
                        setResult(null);
                      }}
                    >
                      Remove image
                    </button>
                  </div>
                )}
                <div className="manual-note">
                  <p>
                    No local AI? Keep writing observations and export them
                    manually. This draft is cleared on reload.
                  </p>
                  <button
                    className="text-button"
                    onClick={exportNotes}
                    disabled={disabled || !text.trim()}
                  >
                    <Download size={14} /> Export manual notes
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="muted">
                  Private notes and any loaded image are excluded. This lab uses
                  fixed choices so identifying free text cannot enter this
                  request.
                </p>
                <div className="public-fields">
                  <label htmlFor="device-category">
                    Device category
                    <select
                      id="device-category"
                      value={publicInput.deviceCategory}
                      disabled={disabled}
                      onChange={(event) =>
                        updatePublic(
                          "deviceCategory",
                          event.target.value as PublicInput["deviceCategory"],
                        )
                      }
                    >
                      {deviceCategories.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="symptom">
                    Reported symptom
                    <select
                      id="symptom"
                      value={publicInput.reportedSymptom}
                      disabled={disabled}
                      onChange={(event) =>
                        updatePublic(
                          "reportedSymptom",
                          event.target.value as PublicInput["reportedSymptom"],
                        )
                      }
                    >
                      {symptomOptions.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="observation">
                    External observation
                    <select
                      id="observation"
                      value={publicInput.externalObservation}
                      disabled={disabled}
                      onChange={(event) =>
                        updatePublic(
                          "externalObservation",
                          event.target
                            .value as PublicInput["externalObservation"],
                        )
                      }
                    >
                      {observationOptions.map((value) => (
                        <option key={value}>{value}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <details className="payload-preview" open>
                  <summary>Inspect exact generation request</summary>
                  <p className="small muted">
                    This JSON is the exact argument submitted to Firebase
                    generateContent. The SDK adds model settings and
                    protocol/authentication metadata. Cloud model:{" "}
                    <code>{config.model ?? "not configured"}</code>.
                  </p>
                  <pre tabIndex={0} aria-label="Outbound generation request">
                    {outbound}
                  </pre>
                </details>
                <label className="approval">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={approval === outbound}
                    onChange={(event) =>
                      setApproval(event.target.checked ? outbound : null)
                    }
                  />
                  <span>
                    I reviewed this request and approve cloud processing for
                    this attempt, including hybrid fallback. App Check may
                    contact Google for attestation.
                  </span>
                </label>
              </>
            )}
            <div className="run-bar">
              <span className="mono small">{policyDetails[policy].code}</span>
              <button
                className="button"
                disabled={
                  disabled ||
                  (!privateMode && approval !== outbound) ||
                  (privateMode && !text.trim())
                }
                onClick={run}
              >
                {busy === "running" ? (
                  <LoaderCircle size={17} className="spin" />
                ) : (
                  <Play size={16} />
                )}{" "}
                {busy === "running" ? "Running inference…" : "Run inference"}
              </button>
            </div>
          </section>
        </div>
        <div className="lab-output">
          <section
            className="panel result-panel"
            aria-labelledby="result-title"
            aria-busy={busy === "running"}
          >
            <div className="panel-header">
              <h2 id="result-title">Structured result</h2>
              <span className="mono small muted">VALIDATED JSON</span>
            </div>
            <div aria-live="polite">
              {busy === "running" ? (
                <div className="empty-result">
                  <LoaderCircle size={32} className="spin" />
                  <h3>Processing this observation.</h3>
                  <p>
                    The trace will show the source reported by Firebase. Keep
                    this tab open.
                  </p>
                </div>
              ) : !result ? (
                <div className="empty-result">
                  <div className="empty-cross">
                    <FlaskConical size={30} />
                  </div>
                  <h3>Evidence starts with a real run.</h3>
                  <p>
                    Choose a policy and submit an observation. A validated
                    response will appear here.
                  </p>
                  <span className="mono small">NO PRE-GENERATED RESULTS</span>
                </div>
              ) : !result.ok ? (
                <div className="result-error">
                  <span className="state-tag">{result.error.code}</span>
                  <h3>This attempt needs attention.</h3>
                  <p>{result.error.message}</p>
                  <Link href="/privacy" className="text-link">
                    Setup & troubleshooting
                  </Link>
                </div>
              ) : (
                <div className="structured-result">
                  <div className="result-category">
                    <span className="eyebrow">
                      AI-INFERRED CATEGORY · REVIEW REQUIRED
                    </span>
                    <h3>{result.data.deviceCategory}</h3>
                  </div>
                  {(
                    [
                      [
                        "Reported symptoms",
                        result.data.reportedSymptoms,
                        "User reports, organized by AI",
                      ],
                      [
                        "Visible observations",
                        result.data.observations,
                        "AI extraction; verify against the original",
                      ],
                      [
                        "Unknown information",
                        result.data.unknownInformation,
                        "Missing evidence, not a diagnosis",
                      ],
                      [
                        "Suggested inspection checks",
                        result.data.suggestedChecks,
                        "AI-selected, non-hazardous observations",
                      ],
                    ] as const
                  ).map(([title, items, caption]) => (
                    <section key={title}>
                      <h4>{title}</h4>
                      <p className="small muted">{caption}</p>
                      {items.length ? (
                        <ul>
                          {items.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted small">
                          None returned. This does not establish absence.
                        </p>
                      )}
                    </section>
                  ))}
                  <details>
                    <summary>View validated JSON</summary>
                    <pre tabIndex={0}>
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </div>
          </section>
          <div className="safety-note">
            <ShieldCheck size={20} />
            <p>
              <strong>Observe before you intervene.</strong> This lab does not
              diagnose faults or establish safety. Stop around swelling, heat,
              leakage or exposed wiring; consult a qualified technician.
            </p>
          </div>
        </div>
      </div>
      <section className="panel trace-panel">
        <div className="panel-header">
          <div>
            <h2>Execution trace</h2>
            <p className="muted small">
              Actual attempts only. Last 30 traces stay in this browser, without
              prompts, images or results.
            </p>
          </div>
          <button className="text-button" disabled={disabled} onClick={clear}>
            <Trash2 size={15} /> Clear lab data
          </button>
        </div>
        {traces.length === 0 ? (
          <div className="trace-empty">
            <Activity size={19} />
            <span>
              No executions yet. Your first attempt will leave a trace here.
            </span>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <caption className="sr-only">
                Sanitized inference execution history
              </caption>
              <thead>
                <tr>
                  <th>Started</th>
                  <th>Task / privacy</th>
                  <th>Requested</th>
                  <th>Actual source</th>
                  <th>Inference / total</th>
                  <th>Network</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {traces.map((trace) => (
                  <tr key={trace.id}>
                    <td className="mono">
                      {new Date(trace.startedAt).toLocaleString()}
                    </td>
                    <td>
                      {trace.task}
                      <span className="cell-secondary">{trace.privacy}</span>
                    </td>
                    <td className="mono">{trace.policy}</td>
                    <td>
                      <span className={`source-tag ${trace.source}`}>
                        {trace.source}
                      </span>
                    </td>
                    <td className="mono">
                      {trace.inferenceDurationMs === null
                        ? "not started"
                        : `${trace.inferenceDurationMs} ms`}
                      <span className="cell-secondary">
                        total {trace.durationMs} ms
                      </span>
                    </td>
                    <td>{trace.online ? "Online" : "Offline"}</td>
                    <td>
                      <span
                        className={
                          trace.status === "success"
                            ? "success-text"
                            : "warning-text"
                        }
                      >
                        {trace.status}
                      </span>
                      {trace.errorCode && (
                        <span className="cell-secondary">
                          {trace.errorCode}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="trace-footnote small muted">
          Source comes from the SDK, never the requested policy. Unknown means
          the SDK did not report a source. Inference duration measures the SDK
          call; total includes preflight and validation.
        </p>
      </section>
    </>
  );
}
