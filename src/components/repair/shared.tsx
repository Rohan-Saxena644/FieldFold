"use client";
import { useEffect, useRef } from "react";
import { deviceCategories } from "@/schemas/repair";
import type { CaptureFields } from "@/schemas/passport";
export function useUnsavedGuard(dirty: boolean) {
  const listener = useRef<((event: BeforeUnloadEvent) => void) | null>(null);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    listener.current = warn;
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return () => {
    if (listener.current)
      window.removeEventListener("beforeunload", listener.current);
  };
}
export function DetailFields({
  value,
  onChange,
  disabled,
}: {
  value: CaptureFields;
  onChange: (next: CaptureFields) => void;
  disabled: boolean;
}) {
  const field = (name: keyof CaptureFields, text: string) =>
    onChange({ ...value, [name]: text });
  return (
    <fieldset className="repair-fields" disabled={disabled}>
      <legend className="sr-only">Repair details</legend>
      <label htmlFor="repair-title">
        Give this repair a name
        <input
          id="repair-title"
          required
          maxLength={120}
          value={value.title}
          onChange={(e) => field("title", e.target.value)}
          placeholder="The keyboard with a stubborn spacebar"
        />
      </label>
      <div className="form-pair">
        <label htmlFor="repair-category">
          Device category
          <select
            id="repair-category"
            value={value.category}
            onChange={(e) => field("category", e.target.value)}
          >
            {deviceCategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label htmlFor="repair-maker">
          Manufacturer <span className="muted">(optional)</span>
          <input
            id="repair-maker"
            maxLength={120}
            value={value.manufacturer}
            onChange={(e) => field("manufacturer", e.target.value)}
          />
        </label>
      </div>
      <label htmlFor="repair-model">
        Model <span className="muted">(optional)</span>
        <input
          id="repair-model"
          maxLength={120}
          value={value.model}
          onChange={(e) => field("model", e.target.value)}
        />
      </label>
      <label htmlFor="repair-symptoms">
        Reported symptoms
        <textarea
          id="repair-symptoms"
          maxLength={4000}
          rows={3}
          value={value.symptoms}
          onChange={(e) => field("symptoms", e.target.value)}
          placeholder="What happens, and when? Record what you know."
        />
      </label>
      <label htmlFor="repair-unknowns">
        What is still unknown?
        <textarea
          id="repair-unknowns"
          maxLength={4000}
          rows={2}
          value={value.unknowns}
          onChange={(e) => field("unknowns", e.target.value)}
          placeholder="Missing observations, uncertain details…"
        />
      </label>
      <label htmlFor="repair-notes">
        Private workshop notes
        <textarea
          id="repair-notes"
          maxLength={8000}
          rows={3}
          value={value.privateNotes}
          onChange={(e) => field("privateNotes", e.target.value)}
          placeholder="Local notes. Never included in cloud requests."
        />
      </label>
    </fieldset>
  );
}
export function SafetyNote() {
  return (
    <p className="repair-safety">
      Record observations, not a safety verdict. Do not open or work on live
      mains, swollen batteries or high-voltage equipment. Stop around heat,
      leakage or exposed wiring and consult a qualified technician.
    </p>
  );
}
