import {
  passportSchema,
  repairCode,
  outcomeLabels,
  type Passport,
  type StoredPhoto,
} from "@/schemas/passport";
export type ExportOptions = {
  includePrivateNotes: boolean;
  includePhoto: boolean;
};
export function exportPassport(
  repair: Passport,
  photo: StoredPhoto | null,
  options: ExportOptions,
) {
  const data = passportSchema.parse(repair);
  // A reviewed snapshot, not an ORDS-compliance or anonymization claim.
  return {
    format: "fieldfold-passport",
    version: 1,
    exportedAt: new Date().toISOString(),
    privacy:
      "Private local export. May identify a device or person. Not approved for publication.",
    included: {
      privateNotes: options.includePrivateNotes,
      photograph: options.includePhoto && Boolean(photo),
    },
    passport: {
      ...data,
      details: {
        ...data.details,
        privateNotes: options.includePrivateNotes
          ? data.details.privateNotes
          : "",
      },
    },
    photograph:
      options.includePhoto && photo
        ? {
            ...photo.prepared,
            note: "Locally resized copy; original available separately in the workspace.",
          }
        : null,
  };
}
export function passportText(repair: Passport, includePrivateNotes: boolean) {
  const r = passportSchema.parse(repair);
  const lines = [
    `FieldFold — ${repairCode(r.id)}`,
    r.details.title,
    "PRIVATE REPAIR RECORD — NOT A SAFETY ASSESSMENT",
    "",
    `Created: ${r.createdAt}`,
    `Updated: ${r.updatedAt}`,
    `Category: ${r.details.category}`,
    `Manufacturer: ${r.details.manufacturer || "Unknown"}`,
    `Model: ${r.details.model || "Unknown"}`,
    `Outcome (user reported): ${outcomeLabels[r.outcome]}`,
    r.outcomeNotes,
    "",
    "REPORTED SYMPTOMS",
    r.details.symptoms || "None recorded.",
    "",
    "OBSERVATIONS",
    ...r.observations.map(
      (o) =>
        `[${o.kind}; ${o.origin === "ai" ? "AI-origin" : "manual"}; ${o.reviewed ? "reviewed" : "unverified"}] ${o.text}`,
    ),
    "",
    "MISSING INFORMATION",
    r.details.unknowns ||
      "None recorded; this does not establish completeness.",
    "",
    "INSPECTION CHECKLIST",
    ...r.checks.map((c) => `[${c.done ? "x" : " "}] ${c.text}`),
    "",
    "REPAIR ATTEMPTS (USER RECORDS, NOT INSTRUCTIONS)",
    ...r.attempts.map(
      (a) =>
        `${a.at}\nRecorded action: ${a.action}\nObserved result: ${a.result}`,
    ),
    "",
    "TIMELINE",
    ...r.timeline.map((e) => `${e.at} — ${e.detail}`),
  ];
  if (r.suggestion)
    lines.push(
      "",
      "UNVERIFIED AI DRAFT",
      JSON.stringify(r.suggestion, null, 2),
    );
  if (includePrivateNotes)
    lines.push("", "PRIVATE NOTES", r.details.privateNotes);
  else
    lines.push(
      "",
      "Private-notes field omitted. Other fields may still contain identifying information.",
    );
  return lines.join("\n");
}
export function downloadFile(data: Blob, name: string) {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
