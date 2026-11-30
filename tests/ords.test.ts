import { describe, expect, it } from "vitest";
import { ordsCsv, ordsRow } from "@/lib/repair/ords";
import { emptyDetails, type Passport } from "@/schemas/passport";
const repair: Passport = {
  schemaVersion: 1,
  id: "c5c1d2a9-9ea3-4e62-a718-fc80645675a7",
  revision: 1,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  details: {
    ...emptyDetails,
    title: "Private title",
    category: "keyboard",
    symptoms: 'A "key"\nfails, sometimes.',
    manufacturer: "=FAKE()",
    privateNotes: "PRIVATE-NOTE-123",
  },
  observations: [],
  checks: [],
  attempts: [],
  timeline: [],
  outcome: "recycled",
  outcomeNotes: "PRIVATE-OUTCOME-123",
  suggestion: null,
};
const context = {
  dataProvider: "Test workshop",
  country: "GBR",
  eventDate: "2026-02-03",
  repairStatus: "Unknown",
};
describe("local ORDS field-aligned CSV", () => {
  it("uses supplied event facts and status rather than inferring from timestamps or retirement", () => {
    const row = ordsRow(repair, context);
    expect(row.event_date).toBe("2026-02-03");
    expect(row.repair_status).toBe("Unknown");
    expect(row.product_category).toBe("PC accessory");
    expect(row.product_category_id).toBe("22");
    expect(row.group_identifier).toBe("");
    expect(row.year_of_manufacture).toBe("");
    const unknown = ordsRow(
      { ...repair, details: { ...repair.details, category: "other" } },
      context,
    );
    expect(unknown.product_category).toBe("");
  });
  it("escapes multiline and quoted CSV cells, neutralizes formulas and excludes private-only fields", () => {
    const csv = ordsCsv(repair, context);
    expect(csv).toContain('"A ""key""\nfails, sometimes."');
    expect(csv).toContain('"\'=FAKE()"');
    expect(csv).not.toContain("PRIVATE-NOTE");
    expect(csv).not.toContain("PRIVATE-OUTCOME");
    expect(csv).not.toContain("Private title");
  });
  it("rejects missing context, invalid dates and missing reported problems", () => {
    expect(() => ordsRow(repair, {})).toThrow();
    expect(() =>
      ordsRow(repair, { ...context, eventDate: "2026-02-30" }),
    ).toThrow();
    expect(() => ordsRow(repair, { ...context, country: "GB" })).toThrow();
    expect(() =>
      ordsRow(
        { ...repair, details: { ...repair.details, symptoms: "" } },
        context,
      ),
    ).toThrow();
  });
});
