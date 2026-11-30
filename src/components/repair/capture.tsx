"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Camera, LockKeyhole, Save, Trash2 } from "lucide-react";
import {
  emptyDetails,
  type CaptureFields,
  type StoredPhoto,
} from "@/schemas/passport";
import { prepareLocalImage } from "@/lib/ai/image";
import { InferenceError, safeError } from "@/lib/ai/errors";
import {
  createRepair,
  discardCapture,
  readCapture,
  saveCapture,
  storageMessage,
} from "@/lib/repair/repository";
import { DetailFields, SafetyNote, useUnsavedGuard } from "./shared";
import { AppLink } from "@/components/layout/app-link";

export function NewRepair() {
  const [draft, setDraft] = useState<CaptureFields>(emptyDetails);
  const [photo, setPhoto] = useState<StoredPhoto | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState("Loading local draft…");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [recovered, setRecovered] = useState(false);
  const revision = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const sequence = useRef(0);
  const actionLock = useRef(false);
  const allowNavigation = useUnsavedGuard(pending || Boolean(error));
  useEffect(() => {
    let active = true;
    readCapture()
      .then(({ draft: saved, photo: image }) => {
        if (!active) return;
        if (saved) {
          revision.current = saved.revision;
          setDraft(saved.fields);
          setRecovered(true);
        }
        setPhoto(image);
        setSaveState(
          saved
            ? "Draft recovered from this browser"
            : "Your draft saves on this device as you type",
        );
        setLoaded(true);
      })
      .catch((e) => {
        if (active) setError(storageMessage(e));
      });
    return () => {
      active = false;
    };
  }, []);
  function persist(next: CaptureFields, image?: StoredPhoto | null) {
    setDraft(next);
    setPending(true);
    setSaveState("Saving locally…");
    const seq = ++sequence.current;
    queue.current = queue.current
      .catch(() => {})
      .then(async () => {
        const saved = await saveCapture(next, revision.current, image);
        revision.current = saved.revision;
        if (seq === sequence.current) {
          setPending(false);
          setError("");
          setSaveState("Draft saved on this device");
        }
      });
    void queue.current.catch((e) => {
      setError(storageMessage(e));
      setSaveState("Not saved — keep this tab open");
    });
    return queue.current;
  }
  async function attach(file?: File) {
    if (!file || actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      const image: StoredPhoto = {
        repairId: "capture",
        original: file,
        prepared: await prepareLocalImage(file),
      };
      await persist(draft, image);
      setPhoto(image);
    } catch (e) {
      setError(
        e instanceof InferenceError
          ? safeError(e).message
          : "Could not save this photograph. Use a valid JPEG/PNG up to 5 MB, and check browser storage.",
      );
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }
  async function begin(event: React.FormEvent) {
    event.preventDefault();
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(true);
    try {
      await persist(draft);
      const repair = await createRepair(draft, revision.current);
      setPending(false);
      setError("");
      // A fragment never reaches the server or service-worker fetch request.
      allowNavigation();
      // Full document navigation is required by the versioned offline shell.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/repairs/workspace#${repair.id}`);
    } catch (e) {
      setError(storageMessage(e));
      actionLock.current = false;
      setBusy(false);
    }
  }
  async function discard() {
    if (
      actionLock.current ||
      !window.confirm(
        "Discard this capture draft and its photograph? Saved repair passports are kept.",
      )
    )
      return;
    actionLock.current = true;
    setBusy(true);
    try {
      await queue.current.catch(() => {});
      await discardCapture(revision.current);
      revision.current = 0;
      setDraft(emptyDetails);
      setPhoto(null);
      setRecovered(false);
      setPending(false);
      setError("");
      setSaveState("Draft discarded");
    } catch (e) {
      setError(storageMessage(e));
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">START WITH WHAT YOU KNOW</p>
          <h1>A new repair.</h1>
          <p className="page-intro">
            A few observations today. A useful record for tomorrow.
          </p>
        </div>
        <span className="pill">
          <LockKeyhole size={14} /> Local capture
        </span>
      </div>
      {error && (
        <div role="alert" className="notice warning">
          {error}{" "}
          {!loaded && (
            <button
              className="text-button"
              onClick={() => window.location.reload()}
            >
              Retry loading
            </button>
          )}
        </div>
      )}
      {recovered && (
        <div className="notice" role="status">
          Your unfinished capture was recovered. Continue here, or discard it to
          start fresh.
        </div>
      )}
      <form onSubmit={begin} className="capture-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>The device & its story</h2>
            <span className="small muted" role="status">
              {saveState}
            </span>
          </div>
          <DetailFields
            value={draft}
            onChange={(next) => {
              void persist(next);
            }}
            disabled={!loaded || busy}
          />
          <div className="run-bar">
            <button
              type="button"
              className="text-button"
              disabled={!loaded || busy}
              onClick={discard}
            >
              <Trash2 size={15} /> Discard draft
            </button>
            <button
              type="submit"
              className="button"
              disabled={!loaded || busy || !draft.title.trim()}
            >
              <Save size={16} /> {busy ? "Working…" : "Create repair passport"}
            </button>
          </div>
        </section>
        <aside className="capture-aside">
          <section className="panel">
            <Camera size={25} />
            <h2>A closer look</h2>
            <p className="muted">
              Optional. Upload a photograph or use your device’s camera. The
              original stays in this browser.
            </p>
            {photo ? (
              <>
                <Image
                  unoptimized
                  width={photo.prepared.width}
                  height={photo.prepared.height}
                  className="repair-photo"
                  src={`data:image/jpeg;base64,${photo.prepared.data}`}
                  alt="Device photograph attached to this private draft"
                />
                <button
                  type="button"
                  className="text-button"
                  disabled={busy}
                  onClick={async () => {
                    try {
                      await persist(draft, null);
                      setPhoto(null);
                    } catch {}
                  }}
                >
                  Remove photograph
                </button>
              </>
            ) : (
              <div className="photo-placeholder">
                <Camera size={36} />
                <span>No photograph yet</span>
              </div>
            )}
            <label className="photo-input" htmlFor="capture-photo">
              Choose JPEG or PNG · up to 5 MB
              <input
                id="capture-photo"
                type="file"
                accept="image/jpeg,image/png"
                disabled={!loaded || busy}
                onChange={(e) => {
                  void attach(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <label className="photo-input" htmlFor="camera-photo">
              Use camera{" "}
              <span className="small muted">(supported mobile browsers)</span>
              <input
                id="camera-photo"
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                disabled={!loaded || busy}
                onChange={(e) => {
                  void attach(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </section>
          <SafetyNote />
          <p className="muted small">
            No model required. Add observations manually now; use local AI in
            the workspace when available.{" "}
            <AppLink className="text-link" href="/repairs">
              Open repair library
            </AppLink>
            .
          </p>
        </aside>
      </form>
    </>
  );
}
