"use client";
import { useState } from "react";
import { localDatabase } from "@/lib/storage/db";
export function RepairDataControls() {
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="panel data-controls">
      <h2>Clear this device’s repair records</h2>
      <p>
        Export important passports first. This permanently deletes all repair
        passports, photographs and the capture draft in this browser. It keeps
        the application’s offline files and separate lab traces.
      </p>
      <label htmlFor="delete-repairs">
        Type DELETE to confirm
        <input
          id="delete-repairs"
          autoComplete="off"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          disabled={busy}
        />
      </label>
      <button
        className="button secondary"
        disabled={confirmation !== "DELETE" || busy}
        onClick={async () => {
          setBusy(true);
          try {
            const db = localDatabase();
            await db.transaction(
              "rw",
              db.repairs,
              db.repairImages,
              db.captureDrafts,
              async () => {
                await db.repairs.clear();
                await db.repairImages.clear();
                await db.captureDrafts.clear();
              },
            );
            setMessage(
              "Repair records and photographs deleted from this browser.",
            );
            setConfirmation("");
          } catch {
            setMessage(
              "Deletion failed. No success is assumed; check browser site-data settings.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        Delete local repair records
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
