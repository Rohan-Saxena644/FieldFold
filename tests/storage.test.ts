import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLabData,
  localDatabase,
  readLocalState,
  savePolicy,
  saveTrace,
  readTraceHistory,
  clearTraceHistory,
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
beforeEach(clearLabData);
describe("browser persistence with fake IndexedDB", () => {
  it("reports corrupt history and clears traces without deleting the policy", async () => {
    await savePolicy("hybrid");
    await saveTrace({
      ...trace(),
      task: "evidence-synthesis",
      policy: "cloud",
      privacy: "approved-public",
    });
    await localDatabase().traces.put({
      ...trace(),
      prompt: "PRIVATE-SECRET",
    } as ExecutionTrace);
    const state = await readTraceHistory();
    expect(state.traces).toHaveLength(1);
    expect(state.invalidCount).toBe(1);
    expect(JSON.stringify(state)).not.toContain("PRIVATE-SECRET");
    await clearTraceHistory();
    expect((await readLocalState()).policy).toBe("hybrid");
    expect((await readTraceHistory()).traces).toHaveLength(0);
  });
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
  it("caps history at 30 and clears lab stores", async () => {
    for (let i = 0; i < 32; i++)
      await saveTrace({
        ...trace(),
        startedAt: new Date(1_700_000_000_000 + i * 1000).toISOString(),
      });
    expect((await readLocalState()).traces).toHaveLength(30);
    await savePolicy("cloud");
    await clearLabData();
    expect(await readLocalState()).toEqual({ policy: "local", traces: [] });
  });
});
