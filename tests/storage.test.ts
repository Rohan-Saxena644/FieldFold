import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLocalData,
  localDatabase,
  readLocalState,
  savePolicy,
  saveTrace,
} from "@/lib/storage/db";
import type { ExecutionTrace } from "@/types/inference";
const trace = (): ExecutionTrace => ({
  id: crypto.randomUUID(),
  startedAt: new Date().toISOString(),
  task: "repair-summary",
  privacy: "private",
  policy: "local",
  source: "unknown",
  durationMs: 12,
  inferenceDurationMs: null,
  online: false,
  status: "error",
  errorCode: "unsupported",
});
beforeEach(clearLocalData);
describe("browser persistence with fake IndexedDB", () => {
  it("retains a preference and sanitized trace across a database reopen", async () => {
    await savePolicy("hybrid");
    const record = trace();
    await saveTrace(record);
    localDatabase().close();
    await localDatabase().open();
    expect(await readLocalState()).toEqual({
      policy: "hybrid",
      traces: [record],
    });
  });
  it("rejects prompt content attached to telemetry", async () => {
    await expect(
      saveTrace({ ...trace(), prompt: "SERIAL-FAKE-729" } as ExecutionTrace),
    ).rejects.toThrow();
    expect((await readLocalState()).traces).toHaveLength(0);
  });
  it("caps history at 30 and clears all FieldFold stores", async () => {
    for (let i = 0; i < 32; i++)
      await saveTrace({
        ...trace(),
        startedAt: new Date(1_700_000_000_000 + i * 1000).toISOString(),
      });
    expect((await readLocalState()).traces).toHaveLength(30);
    await savePolicy("cloud");
    await clearLocalData();
    expect(await readLocalState()).toEqual({ policy: "local", traces: [] });
  });
});
