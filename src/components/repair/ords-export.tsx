"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import {
  ordsContextSchema,
  ordsCsv,
  ordsStatuses,
  type OrdsContext,
} from "@/lib/repair/ords";
import { downloadFile } from "@/lib/repair/export";
import { repairCode, type Passport } from "@/schemas/passport";

export function OrdsExport({
  repair,
  disabled,
}: {
  repair: Passport;
  disabled: boolean;
}) {
  const [context, setContext] = useState<OrdsContext>({
    dataProvider: "",
    country: "",
    eventDate: "",
    repairStatus: "Unknown",
  });
  const [reviewed, setReviewed] = useState<string | null>(null);
  const parsed = ordsContextSchema.safeParse(context);
  const csv =
    parsed.success && repair.details.symptoms.trim()
      ? ordsCsv(repair, parsed.data)
      : "";
  function update(key: keyof OrdsContext, value: string) {
    setContext((c) => ({ ...c, [key]: value }));
    setReviewed(null);
  }
  return (
    <section className="panel">
      <h2>ORDS field-aligned export</h2>
      <p className="small muted">
        A private CSV using Open Repair Data Standard 0.3 field names. Review
        the actual repair event information; the journal creation date is not
        assumed to be an event date. This does not certify full ORDS compliance
        or publish anything.
      </p>
      <fieldset className="journal-form" disabled={disabled}>
        <legend className="sr-only">Repair event context</legend>
        <label>
          Data provider (you or your organization)
          <input
            maxLength={120}
            value={context.dataProvider}
            onChange={(e) => update("dataProvider", e.target.value)}
          />
        </label>
        <label>
          Country (ISO three-letter code)
          <input
            maxLength={3}
            placeholder="e.g. GBR"
            value={context.country}
            onChange={(e) => update("country", e.target.value.toUpperCase())}
          />
        </label>
        <label>
          Actual repair event date
          <input
            type="date"
            value={context.eventDate}
            onChange={(e) => update("eventDate", e.target.value)}
          />
        </label>
        <label>
          Reported ORDS status
          <select
            value={context.repairStatus}
            onChange={(e) => update("repairStatus", e.target.value)}
          >
            {ordsStatuses.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </fieldset>
      <p className="small muted">
        Use Unknown when repairability is not established. “Not repaired” or
        “recycled” alone does not establish “End of life”. Unavailable age,
        year, group and barrier fields remain empty; other/unknown categories
        stay unmapped. Symptoms and brand may identify a device. Notes, photos
        and AI drafts are excluded.
      </p>
      {!csv ? (
        <p className="small">
          Enter provider, country and a valid event date, and save a reported
          problem first.
        </p>
      ) : (
        <>
          <details className="payload-preview">
            <summary>Review exact CSV</summary>
            <pre tabIndex={0}>{csv}</pre>
          </details>
          <label className="approval">
            <input
              type="checkbox"
              disabled={disabled}
              checked={reviewed === csv}
              onChange={(e) => setReviewed(e.target.checked ? csv : null)}
            />
            <span>
              I checked the event details, country code, outcome and private
              content in this export.
            </span>
          </label>
          <button
            className="button secondary"
            disabled={disabled || reviewed !== csv}
            onClick={() => {
              downloadFile(
                new Blob([csv], { type: "text/csv;charset=utf-8" }),
                `${repairCode(repair.id)}-ords.csv`,
              );
              setReviewed(null);
            }}
          >
            <Download size={15} />
            Download ORDS CSV
          </button>
        </>
      )}
      <p className="small muted">
        Formula-like cells are prefixed with an apostrophe for spreadsheet
        safety.{" "}
        <a
          href="https://standard.openrepair.org/standard.html"
          target="_blank"
          rel="noreferrer"
        >
          Read the standard
        </a>
        .
      </p>
    </section>
  );
}
