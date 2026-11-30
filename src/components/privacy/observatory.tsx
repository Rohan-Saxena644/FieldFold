"use client";
import { useEffect, useState } from "react";
import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import { clearTraceHistory, readTraceHistory } from "@/lib/storage/db";
import { traceSchema, type ExecutionTrace } from "@/types/inference";
import { downloadFile } from "@/lib/repair/export";
import { AppLink } from "@/components/layout/app-link";

export function Observatory() {
  const [traces, setTraces] = useState<ExecutionTrace[]>([]);
  const [invalid, setInvalid] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [filter, setFilter] = useState("all");
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      const state = await readTraceHistory();
      setTraces(state.traces);
      setInvalid(state.invalidCount);
    } catch {
      setError(
        "Browser trace storage is unavailable. History could not be read.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    let active = true;
    readTraceHistory()
      .then((state) => {
        if (active) {
          setTraces(state.traces);
          setInvalid(state.invalidCount);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Browser trace storage is unavailable. History could not be read.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const visible = traces.filter((t) => filter === "all" || t.policy === filter);
  const counts = {
    local: visible.filter((t) => t.source === "on-device").length,
    cloud: visible.filter((t) => t.source === "cloud").length,
    unknown: visible.filter((t) => t.source === "unknown").length,
  };
  async function clear() {
    if (
      !window.confirm(
        "Delete the saved inference history? Repair passports and preferences will stay.",
      )
    )
      return;
    setBusy(true);
    try {
      await clearTraceHistory();
      setTraces([]);
      setInvalid(0);
      setError("");
    } catch {
      setError("The saved history could not be deleted.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">FOLLOW THE DATA</p>
          <h1>Privacy observatory.</h1>
          <p className="page-intro">Measured attempts. Visible boundaries.</p>
        </div>
        <ShieldCheck size={30} />
      </div>
      <section className="panel evidence-panel">
        <h2>What can travel</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Activity</th>
                <th>Data boundary</th>
                <th>When it leaves</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Repair journal & photos</td>
                <td>Private browser storage; optional local-only AI</td>
                <td>Never uploaded by FieldFold</td>
              </tr>
              <tr>
                <td>Historical search</td>
                <td>Bundled public records; deterministic local ranking</td>
                <td>Only external source links contact their host</td>
              </tr>
              <tr>
                <td>Cloud comparison</td>
                <td>
                  Three enum choices, selected bundled records, fixed
                  instructions
                </td>
                <td>After exact request review and one-attempt approval</td>
              </tr>
              <tr>
                <td>Hybrid lab</td>
                <td>Three enum choices and fixed instructions</td>
                <td>Cloud fallback possible after one-attempt approval</td>
              </tr>
              <tr>
                <td>Optional contribution</td>
                <td>
                  Fixed-choice category, symptom, observation and outcome only
                </td>
                <td>
                  Only when configured and separately approved; no automatic
                  sync
                </td>
              </tr>
              <tr>
                <td>Exports</td>
                <td>User-initiated local files; may contain private data</td>
                <td>You control sharing after download</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="small muted">
          Firebase adds protocol and authentication metadata. Cloud services
          receive network metadata such as IP address; App Check contacts Google
          for attestation. Fixed-choice payloads are data-minimized, not a
          guarantee of network anonymity.
        </p>
      </section>
      <section className="panel evidence-panel">
        <div className="panel-header">
          <div>
            <h2 id="saved-inference-attempts">Saved inference attempts</h2>
            <p className="small muted">
              Last 30 across repair AI, the lab and evidence comparison in this
              browser. No prompts, identifiers, photographs, outputs or provider
              error messages. No remote telemetry.
            </p>
          </div>
          <button className="text-button" disabled={busy} onClick={refresh}>
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
        {error && (
          <p role="alert" className="notice warning">
            {error}
          </p>
        )}
        {invalid > 0 && (
          <p role="status">
            {invalid} invalid trace record(s) could not be displayed. Clear
            history to remove them.
          </p>
        )}
        <label>
          Requested policy
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All policies</option>
            <option value="local">Local only</option>
            <option value="hybrid">Hybrid</option>
            <option value="cloud">Cloud only</option>
          </select>
        </label>
        <p className="small">
          {visible.length} saved attempts in this view · SDK source:{" "}
          {counts.local} on-device, {counts.cloud} cloud, {counts.unknown}{" "}
          unknown. These counts include failed attempts; they are not a
          benchmark.
        </p>
        {!visible.length ? (
          <p>
            No saved attempts in this view.{" "}
            <AppLink href="/lab">Open the Inference Lab</AppLink> to make an
            explicit test.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Time / task</th>
                  <th>Input class</th>
                  <th>Requested / actual</th>
                  <th>Total / inference</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <time dateTime={t.startedAt}>
                        {new Date(t.startedAt).toLocaleString()}
                      </time>
                      <br />
                      {t.task}
                    </td>
                    <td>
                      {t.privacy}
                      <br />
                      {t.online ? "Browser online" : "Browser offline"}
                    </td>
                    <td>
                      {t.policy} / {t.source}
                    </td>
                    <td>
                      {t.durationMs} ms /{" "}
                      {t.inferenceDurationMs === null
                        ? "not started"
                        : `${t.inferenceDurationMs} ms`}
                    </td>
                    <td>
                      {t.status}
                      {t.errorCode ? ` · ${t.errorCode}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">
          Source comes from the SDK or remains unknown, including on failures.
          Total time includes validation and readiness; inference time covers
          the provider call. Browser online status does not prove internet
          reachability. Traces are local application records, not tamper-proof
          audit logs.
        </p>
        <div className="inline-actions">
          <button
            className="button secondary"
            disabled={busy || !visible.length}
            onClick={() =>
              downloadFile(
                new Blob(
                  [
                    JSON.stringify(
                      {
                        format: "fieldfold-inference-history",
                        version: 1,
                        exportedAt: new Date().toISOString(),
                        traces: visible.map((t) => traceSchema.parse(t)),
                      },
                      null,
                      2,
                    ),
                  ],
                  { type: "application/json" },
                ),
                "fieldfold-inference-history.json",
              )
            }
          >
            <Download size={15} />
            Export visible history
          </button>
          <button
            className="text-button"
            disabled={busy || (!traces.length && !invalid)}
            onClick={clear}
          >
            Clear inference history
          </button>
        </div>
      </section>
    </>
  );
}
