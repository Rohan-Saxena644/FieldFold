import { z } from "zod";
import { passportSchema, type Passport } from "@/schemas/passport";

export const ordsStatuses = [
  "Fixed",
  "Repairable",
  "End of life",
  "Unknown",
] as const;
export const ordsContextSchema = z
  .object({
    dataProvider: z.string().trim().min(1).max(120),
    country: z
      .string()
      .regex(/^[A-Z]{3}$/, "Enter the three-letter ISO country code."),
    eventDate: z.iso.date(),
    repairStatus: z.enum(ordsStatuses),
  })
  .strict();
export type OrdsContext = z.infer<typeof ordsContextSchema>;
export function ordsRow(passport: Passport, context: unknown) {
  const repair = passportSchema.parse(passport);
  const c = ordsContextSchema.parse(context);
  if (!repair.details.symptoms.trim())
    throw new Error("Record and save the reported problem before exporting.");
  // Do not infer event date, country, provider or repairability from a local creation timestamp/outcome.
  const category = repair.details.category;
  return {
    id: `fieldfold-${repair.id}`,
    data_provider: c.dataProvider,
    country: c.country,
    partner_product_category: category,
    product_category:
      category === "headphones"
        ? "Headphones"
        : ["keyboard", "mouse"].includes(category)
          ? "PC accessory"
          : "",
    product_category_id:
      category === "headphones"
        ? "11"
        : ["keyboard", "mouse"].includes(category)
          ? "22"
          : "",
    brand: repair.details.manufacturer,
    year_of_manufacture: "",
    product_age: "",
    repair_status: c.repairStatus,
    repair_barrier_if_end_of_life: "",
    group_identifier: "",
    event_date: c.eventDate,
    problem: repair.details.symptoms,
  };
}
function cell(value: string) {
  // Spreadsheet formula injection protection. Leading apostrophe is an intentional export transformation.
  const safe =
    /^[\s]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
export function ordsCsv(passport: Passport, context: unknown) {
  const row = ordsRow(passport, context);
  return (
    Object.keys(row).map(cell).join(",") +
    "\r\n" +
    Object.values(row).map(cell).join(",") +
    "\r\n"
  );
}
