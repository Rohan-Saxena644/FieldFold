"use client";
import { useEffect, useState } from "react";
import { Download, HardDrive } from "lucide-react";
interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}
export function WorkshopStatus() {
  const [status, setStatus] = useState(
    process.env.NODE_ENV === "production"
      ? "Preparing offline workshop…"
      : "Offline setup requires a production build",
  );
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(
    null,
  );
  const [durable, setDurable] = useState("");
  useEffect(() => {
    const install = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", install);
    if (process.env.NODE_ENV !== "production")
      return () => window.removeEventListener("beforeinstallprompt", install);
    let active = true;
    const controller = () => {
      if (active && navigator.serviceWorker.controller)
        setStatus("Application ready offline · AI readiness is separate");
    };
    if (!("serviceWorker" in navigator) || !window.isSecureContext) {
      // Async notification avoids work during render and supports unsupported browsers.
      Promise.resolve().then(() => {
        if (active)
          setStatus("Offline shell unavailable here; use localhost or HTTPS");
      });
      return () => {
        active = false;
        window.removeEventListener("beforeinstallprompt", install);
      };
    }
    navigator.serviceWorker.addEventListener("controllerchange", controller);
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (!active) return;
        controller();
        if (registration.active && !navigator.serviceWorker.controller)
          setStatus("Offline files installed · reload once to use them");
        const waiting = () => {
          if (active && registration.waiting)
            setStatus(
              "Update ready · save your work, close all FieldFold tabs, then reopen",
            );
        };
        waiting();
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            waiting();
            if (active && worker.state === "redundant")
              setStatus("Offline setup failed. Reconnect and reload to retry.");
            if (active && worker.state === "activated") controller();
          });
        });
      })
      .catch(() => {
        if (active)
          setStatus("Offline setup failed. Reconnect and reload to retry.");
      });
    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", install);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        controller,
      );
    };
  }, []);
  return (
    <div className="workshop-status">
      <span role="status">
        <HardDrive size={14} />
        {status}
      </span>
      <div className="inline-actions">
        {installPrompt && (
          <button
            className="text-button"
            onClick={async () => {
              try {
                const result = await installPrompt.prompt();
                setDurable(
                  result.outcome === "accepted"
                    ? "Install request accepted by the browser."
                    : "Installation dismissed; the web app still works.",
                );
              } catch {
                setDurable("Use your browser's install menu if available.");
              } finally {
                setInstallPrompt(null);
              }
            }}
          >
            <Download size={14} /> Install app
          </button>
        )}
        <button
          className="text-button"
          onClick={async () => {
            try {
              const granted = await navigator.storage?.persist?.();
              setDurable(
                granted
                  ? "Persistent storage granted. Exports are still recommended."
                  : "Persistence not granted by this browser. Export important records as a backup.",
              );
            } catch {
              setDurable(
                "Could not request persistent storage. Export important records.",
              );
            }
          }}
        >
          Request durable storage
        </button>
      </div>
      {durable && <p role="status">{durable}</p>}
    </div>
  );
}
