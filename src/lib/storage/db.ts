import Dexie, { type Table } from "dexie";
import {
  policySchema,
  traceSchema,
  type ExecutionTrace,
  type InferencePolicy,
} from "@/types/inference";

import type { Passport, CaptureDraft, StoredPhoto } from "@/schemas/passport";

export class FieldFoldDatabase extends Dexie {
  preferences!: Table<{ key: string; value: InferencePolicy }, string>;
  traces!: Table<ExecutionTrace, string>;
  repairs!: Table<Passport, string>;
  captureDrafts!: Table<CaptureDraft, string>;
  repairImages!: Table<StoredPhoto, string>;
  constructor(name = "fieldfold-v1") {
    super(name);
    this.version(1).stores({ preferences: "key", traces: "id,startedAt" });
    this.version(2).stores({
      repairs: "id,updatedAt,outcome",
      captureDrafts: "id",
      repairImages: "repairId",
    });
  }
}
let database: FieldFoldDatabase | undefined;
export function localDatabase() {
  return (database ??= new FieldFoldDatabase());
}
export async function readLocalState() {
  const db = localDatabase();
  const preference = await db.preferences.get("policy");
  const parsed = policySchema.safeParse(preference?.value);
  const records = await db.traces
    .orderBy("startedAt")
    .reverse()
    .limit(30)
    .toArray();
  return {
    policy: parsed.success ? parsed.data : ("local" as const),
    traces: records.flatMap((record) => {
      const result = traceSchema.safeParse(record);
      return result.success ? [result.data] : [];
    }),
  };
}
export async function savePolicy(policy: InferencePolicy) {
  await localDatabase().preferences.put({
    key: "policy",
    value: policySchema.parse(policy),
  });
}
export async function saveTrace(trace: ExecutionTrace) {
  const clean = traceSchema.parse(trace); // Strict validation rejects extra prompt/image/error fields.
  const db = localDatabase();
  await db.transaction("rw", db.traces, async () => {
    await db.traces.put(clean);
    const old = await db.traces
      .orderBy("startedAt")
      .reverse()
      .offset(30)
      .primaryKeys();
    await db.traces.bulkDelete(old);
  });
}
export async function clearLabData() {
  const db = localDatabase();
  await db.transaction("rw", db.preferences, db.traces, async () => {
    await db.preferences.clear();
    await db.traces.clear();
  });
}
export async function readTraceHistory() {
  const records = await localDatabase()
    .traces.orderBy("startedAt")
    .reverse()
    .limit(30)
    .toArray();
  const parsed = records.map((record) => traceSchema.safeParse(record));
  return {
    traces: parsed.flatMap((r) => (r.success ? [r.data] : [])),
    invalidCount: parsed.filter((r) => !r.success).length,
  };
}
export async function clearTraceHistory() {
  await localDatabase().traces.clear();
}
