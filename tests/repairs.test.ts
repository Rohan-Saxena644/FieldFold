import "fake-indexeddb/auto";
import Dexie from "dexie";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  localDatabase,
  FieldFoldDatabase,
  clearLabData,
} from "@/lib/storage/db";
import {
  createRepair,
  readCapture,
  saveCapture,
  readRepair,
  updateRepair,
  listRepairs,
  discardCapture,
} from "@/lib/repair/repository";
import { emptyDetails, type StoredPhoto } from "@/schemas/passport";
import { exportPassport, passportText } from "@/lib/repair/export";
const fields = {
  ...emptyDetails,
  title: "Workshop keyboard",
  category: "keyboard" as const,
  symptoms: "Spacebar sometimes misses.",
  privateNotes: "Fictional owner OWNER-FAKE-837; serial SERIAL-FAKE-729",
};
const photo = (): StoredPhoto => ({
  repairId: "capture",
  original: new Blob([new Uint8Array([255, 216, 255, 224])], {
    type: "image/jpeg",
  }),
  prepared: { mimeType: "image/jpeg", data: "YWJj", width: 1, height: 1 },
});
async function create(withPhoto = false) {
  const draft = await saveCapture(fields, 0, withPhoto ? photo() : undefined);
  return createRepair(fields, draft.revision);
}
beforeEach(async () => {
  vi.restoreAllMocks();
  const db = localDatabase();
  await db.transaction(
    "rw",
    db.repairs,
    db.captureDrafts,
    db.repairImages,
    db.traces,
    async () => {
      await db.repairs.clear();
      await db.captureDrafts.clear();
      await db.repairImages.clear();
      await db.traces.clear();
    },
  );
});
describe("durable local repair records (fake IndexedDB)", () => {
  it("recovers a partial capture and its original photograph after database reopen", async () => {
    await saveCapture({ ...fields, title: "" }, 0, photo());
    const db = localDatabase();
    db.close();
    await db.open();
    const recovered = await readCapture();
    expect(recovered.draft?.fields.title).toBe("");
    expect(recovered.draft?.fields.privateNotes).toBe(fields.privateNotes);
    expect(recovered.photo?.original.size).toBe(4);
  });
  it("atomically converts capture to a passport with photo and initial timeline", async () => {
    const r = await create(true);
    expect(r.timeline).toHaveLength(1);
    expect(r.outcome).toBe("active");
    expect((await readCapture()).draft).toBeNull();
    expect((await readCapture()).photo).toBeNull();
    const saved = await readRepair(r.id);
    expect(saved.repair.details).toEqual(fields);
    expect(saved.photo?.prepared.data).toBe("YWJj");
    expect(saved.photo?.repairId).toBe(r.id);
    expect(await localDatabase().traces.count()).toBe(0);
  });
  it("cannot consume the same capture twice", async () => {
    const capture = await saveCapture(fields, 0);
    await createRepair(fields, capture.revision);
    await expect(createRepair(fields, capture.revision)).rejects.toThrow();
    expect(await localDatabase().repairs.count()).toBe(1);
  });
  it("preserves the capture if a photo write fails during passport creation", async () => {
    const saved = await saveCapture(fields, 0, photo());
    vi.spyOn(localDatabase().repairImages, "put").mockRejectedValueOnce(
      new Error("synthetic storage failure"),
    );
    await expect(createRepair(fields, saved.revision)).rejects.toThrow();
    expect(await localDatabase().repairs.count()).toBe(0);
    expect((await readCapture()).draft?.revision).toBe(saved.revision);
    expect((await readCapture()).photo).not.toBeNull();
  });
  it("rejects a stale draft write and stale discard from another tab", async () => {
    await saveCapture(fields, 0);
    await expect(
      saveCapture({ ...fields, title: "Stale edit" }, 0),
    ).rejects.toThrow("another tab");
    await expect(discardCapture(0)).rejects.toThrow("another tab");
    expect((await readCapture()).draft?.fields.title).toBe(fields.title);
  });
  it("saves details, an observation, a check, an attempt and an outcome across reopening", async () => {
    let r = await create(true);
    r = await updateRepair(
      r.id,
      r.revision,
      (r) => ({ ...r, details: { ...r.details, model: "Example model" } }),
      { kind: "details", detail: "Details updated." },
    );
    r = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        observations: [
          {
            id: crypto.randomUUID(),
            at: new Date().toISOString(),
            text: "No visible damage",
            kind: "observed",
            origin: "manual",
            reviewed: true,
          },
        ],
      }),
      { kind: "observation", detail: "Observation recorded." },
    );
    r = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        checks: r.checks.map((c, i) => ({ ...c, done: i === 0 })),
      }),
      { kind: "check", detail: "Check recorded." },
    );
    r = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        attempts: [
          {
            id: crypto.randomUUID(),
            at: new Date().toISOString(),
            action: "Recorded previous technician inspection",
            result: "Symptom still present",
          },
        ],
      }),
      { kind: "attempt", detail: "Attempt recorded." },
    );
    r = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        outcome: "unrepaired",
        outcomeNotes: "Needs qualified inspection",
      }),
      { kind: "outcome", detail: "Outcome recorded." },
    );
    localDatabase().close();
    await localDatabase().open();
    const saved = (await readRepair(r.id)).repair;
    expect(saved).toEqual(r);
    expect(saved.timeline).toHaveLength(6);
    expect(saved.revision).toBe(6);
    expect((await listRepairs())[0]?.outcome).toBe("unrepaired");
    const reopened = await updateRepair(
      r.id,
      r.revision,
      (r) => ({ ...r, outcome: "active" }),
      { kind: "outcome", detail: "Reopened." },
    );
    expect(reopened.outcome).toBe("active");
  });
  it("rejects stale repair updates without overwriting current data", async () => {
    const r = await create();
    await updateRepair(
      r.id,
      r.revision,
      (r) => ({ ...r, details: { ...r.details, title: "Newer edit" } }),
      { kind: "details", detail: "Updated." },
    );
    await expect(
      updateRepair(r.id, r.revision, (r) => ({ ...r, details: fields }), {
        kind: "details",
        detail: "Stale.",
      }),
    ).rejects.toThrow("another tab");
    expect((await readRepair(r.id)).repair.details.title).toBe("Newer edit");
  });
  it("rejects malformed updates and preserves the record", async () => {
    const r = await create();
    await expect(
      updateRepair(
        r.id,
        r.revision,
        (r) => ({ ...r, details: { ...r.details, title: "" } }),
        { kind: "details", detail: "Invalid." },
      ),
    ).rejects.toThrow("validated");
    expect((await readRepair(r.id)).repair).toEqual(r);
  });
  it("retains immutable IDs, creation time and audit history during updates", async () => {
    const r = await create();
    const updated = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        id: crypto.randomUUID(),
        createdAt: "2000-01-01T00:00:00.000Z",
        timeline: [],
      }),
      { kind: "details", detail: "Updated." },
    );
    expect(updated.id).toBe(r.id);
    expect(updated.createdAt).toBe(r.createdAt);
    expect(updated.timeline).toHaveLength(2);
  });
  it("removes a photo atomically and retains the repair", async () => {
    const r = await create(true);
    await updateRepair(
      r.id,
      r.revision,
      (r) => r,
      { kind: "photo", detail: "Removed." },
      null,
    );
    expect((await readRepair(r.id)).photo).toBeNull();
    expect(await localDatabase().repairs.count()).toBe(1);
  });
  it("clearing lab data does not delete private repair records or photographs", async () => {
    const r = await create(true);
    await clearLabData();
    expect((await readRepair(r.id)).photo).not.toBeNull();
  });
  it("does not silently hide a corrupt passport from the library", async () => {
    const r = await create();
    await localDatabase().repairs.update(r.id, { revision: -1 });
    await expect(listRepairs()).rejects.toThrow("validated");
  });
  it("rejects corrupted stored image metadata without changing the passport", async () => {
    const r = await create(true);
    const image = (await readRepair(r.id)).photo!;
    await localDatabase().repairImages.put({
      ...image,
      prepared: { ...image.prepared, data: "not base64!" },
    });
    await expect(readRepair(r.id)).rejects.toThrow("validated");
    expect(await localDatabase().repairs.get(r.id)).toEqual(r);
  });
  it("exports saved records with explicit private-note and photo choices", async () => {
    const r = await create(true);
    const { photo: image } = await readRepair(r.id);
    const minimal = exportPassport(r, image, {
      includePrivateNotes: false,
      includePhoto: false,
    });
    expect(minimal.passport.details.privateNotes).toBe("");
    expect(minimal.photograph).toBeNull();
    expect(JSON.stringify(minimal)).not.toContain("OWNER-FAKE-837");
    const complete = exportPassport(r, image, {
      includePrivateNotes: true,
      includePhoto: true,
    });
    expect(complete.passport.details.privateNotes).toBe(fields.privateNotes);
    expect(complete.photograph?.data).toBe("YWJj");
    expect(passportText(r, false)).not.toContain("OWNER-FAKE-837");
    expect(passportText(r, true)).toContain("OWNER-FAKE-837");
    expect(passportText(r, true)).toContain("NOT A SAFETY ASSESSMENT");
  });
  it("keeps AI provenance after a user correction", async () => {
    const r = await create();
    const id = crypto.randomUUID();
    const added = await updateRepair(
      r.id,
      r.revision,
      (r) => ({
        ...r,
        observations: [
          {
            id,
            text: "Uncertain mark",
            kind: "hypothesis",
            origin: "ai",
            reviewed: false,
            at: new Date().toISOString(),
          },
        ],
      }),
      { kind: "ai", detail: "Unverified AI draft." },
    );
    const edited = await updateRepair(
      r.id,
      added.revision,
      (r) => ({
        ...r,
        observations: r.observations.map((o) => ({
          ...o,
          text: "Verified scratch",
          kind: "observed",
          reviewed: true,
        })),
      }),
      { kind: "observation", detail: "User review." },
    );
    expect(edited.observations[0]).toMatchObject({
      origin: "ai",
      kind: "observed",
      reviewed: true,
    });
  });
});
describe("Phase 1 database migration", () => {
  it("adds repair stores without losing lab preferences or traces", async () => {
    const name = `migration-${crypto.randomUUID()}`;
    const old = new Dexie(name);
    old.version(1).stores({ preferences: "key", traces: "id,startedAt" });
    await old.table("preferences").put({ key: "policy", value: "local" });
    await old.table("traces").put({
      id: "historical-test-trace",
      startedAt: new Date().toISOString(),
    });
    old.close();
    const next = new FieldFoldDatabase(name);
    try {
      await next.open();
      expect(await next.preferences.get("policy")).toEqual({
        key: "policy",
        value: "local",
      });
      expect(await next.traces.count()).toBe(1);
      expect(await next.repairs.count()).toBe(0);
      expect(await next.repairImages.count()).toBe(0);
    } finally {
      await next.delete();
    }
  });
});
