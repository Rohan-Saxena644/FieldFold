import Dexie, { type Table } from "dexie";
import {
  policySchema,
  traceSchema,
  type ExecutionTrace,
  type InferencePolicy,
} from "@/types/inference";

class FieldFoldDatabase extends Dexie {
  preferences!: Table<{ key: string; value: InferencePolicy }, string>;
  traces!: Table<ExecutionTrace, string>;
  constructor() {
    super("fieldfold-v1");
    this.version(1).stores({ preferences: "key", traces: "id,startedAt" });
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
export async function clearLocalData() {
  const db = localDatabase();
  await db.transaction("rw", db.preferences, db.traces, async () => {
    await db.preferences.clear();
    await db.traces.clear();
  });
}
