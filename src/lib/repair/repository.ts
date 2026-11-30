import { z } from "zod";
import { localDatabase } from "@/lib/storage/db";
import { inspectionChecks } from "@/schemas/repair";
import {
  captureDraftSchema,
  captureSchema,
  detailSchema,
  localPhotoSchema,
  passportSchema,
  type CaptureFields,
  type Passport,
  type StoredPhoto,
} from "@/schemas/passport";

export class RepairStorageError extends Error {
  constructor(public code: "conflict" | "missing" | "invalid" | "storage") {
    super(
      {
        conflict:
          "This record changed in another tab. Your edits have not overwritten it. Copy any unsaved text, then reload the saved version.",
        missing:
          "This repair is no longer in this browser. Return to the library or restore from your exported notes manually.",
        invalid:
          "This record could not be validated. Your saved data has not been overwritten.",
        storage:
          "Browser storage could not save this change. Keep this tab open, export your notes, and check available space or site-data permissions.",
      }[code],
    );
  }
}
export function storageMessage(error: unknown): string {
  return error instanceof RepairStorageError
    ? error.message
    : new RepairStorageError("storage").message;
}
function validated<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new RepairStorageError("invalid");
  return result.data;
}
function validatePhoto(photo: StoredPhoto): StoredPhoto {
  if (
    !(photo.original instanceof Blob) ||
    !["image/jpeg", "image/png"].includes(photo.original.type) ||
    photo.original.size === 0 ||
    photo.original.size > 5 * 1024 * 1024
  )
    throw new RepairStorageError("invalid");
  return {
    repairId: photo.repairId,
    original: photo.original,
    prepared: validated(localPhotoSchema, photo.prepared),
  };
}
export async function readCapture() {
  const db = localDatabase();
  return db.transaction("r", db.captureDrafts, db.repairImages, async () => {
    const row = await db.captureDrafts.get("capture");
    const photo = await db.repairImages.get("capture");
    return {
      draft: row ? validated(captureDraftSchema, row) : null,
      photo: photo ? validatePhoto(photo) : null,
    };
  });
}
export async function saveCapture(
  fields: CaptureFields,
  revision: number,
  photo?: StoredPhoto | null,
) {
  const data = validated(captureSchema, fields);
  const image = photo ? validatePhoto(photo) : photo;
  const db = localDatabase();
  return db.transaction("rw", db.captureDrafts, db.repairImages, async () => {
    const current = await db.captureDrafts.get("capture");
    if ((current?.revision ?? 0) !== revision)
      throw new RepairStorageError("conflict");
    const next = {
      id: "capture" as const,
      revision: revision + 1,
      updatedAt: new Date().toISOString(),
      fields: data,
    };
    await db.captureDrafts.put(next);
    if (image === null) await db.repairImages.delete("capture");
    else if (image)
      await db.repairImages.put({ ...image, repairId: "capture" });
    return next;
  });
}
export async function discardCapture(revision: number) {
  const db = localDatabase();
  await db.transaction("rw", db.captureDrafts, db.repairImages, async () => {
    const current = await db.captureDrafts.get("capture");
    if ((current?.revision ?? 0) !== revision)
      throw new RepairStorageError("conflict");
    await db.captureDrafts.delete("capture");
    await db.repairImages.delete("capture");
  });
}
export async function createRepair(
  fields: CaptureFields,
  captureRevision: number,
): Promise<Passport> {
  const details = validated(detailSchema, fields);
  const now = new Date().toISOString();
  const passport: Passport = {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    revision: 1,
    createdAt: now,
    updatedAt: now,
    details,
    observations: [],
    attempts: [],
    checks: inspectionChecks.map((text) => ({
      id: crypto.randomUUID(),
      text,
      done: false,
    })),
    outcome: "active",
    outcomeNotes: "",
    suggestion: null,
    timeline: [
      {
        id: crypto.randomUUID(),
        at: now,
        kind: "created",
        detail: "Repair passport created locally.",
      },
    ],
  };
  const db = localDatabase();
  return db.transaction(
    "rw",
    db.repairs,
    db.captureDrafts,
    db.repairImages,
    async () => {
      const capture = await db.captureDrafts.get("capture");
      if ((capture?.revision ?? 0) !== captureRevision)
        throw new RepairStorageError("conflict");
      // Only one tab can consume a saved capture; create requires a durable draft.
      if (!capture) throw new RepairStorageError("missing");
      const photo = await db.repairImages.get("capture");
      await db.repairs.add(validated(passportSchema, passport));
      if (photo)
        await db.repairImages.put({
          ...validatePhoto(photo),
          repairId: passport.id,
        });
      await db.captureDrafts.delete("capture");
      await db.repairImages.delete("capture");
      return passport;
    },
  );
}
export async function readRepair(id: string) {
  if (!z.string().uuid().safeParse(id).success)
    throw new RepairStorageError("missing");
  const db = localDatabase();
  return db.transaction("r", db.repairs, db.repairImages, async () => {
    const row = await db.repairs.get(id);
    if (!row) throw new RepairStorageError("missing");
    const photo = await db.repairImages.get(id);
    return {
      repair: validated(passportSchema, row),
      photo: photo ? validatePhoto(photo) : null,
    };
  });
}
export async function listRepairs() {
  const rows = await localDatabase()
    .repairs.orderBy("updatedAt")
    .reverse()
    .toArray();
  // Report corrupt records; never silently make them disappear from an archive.
  return rows.map((row) => validated(passportSchema, row));
}
export async function updateRepair(
  id: string,
  expectedRevision: number,
  mutate: (current: Passport) => Passport,
  event: { kind: Passport["timeline"][number]["kind"]; detail: string },
  photo?: StoredPhoto | null,
) {
  const image = photo ? validatePhoto(photo) : photo;
  const db = localDatabase();
  return db.transaction("rw", db.repairs, db.repairImages, async () => {
    const row = await db.repairs.get(id);
    if (!row) throw new RepairStorageError("missing");
    const current = validated(passportSchema, row);
    if (current.revision !== expectedRevision)
      throw new RepairStorageError("conflict");
    const at = new Date().toISOString();
    const next = validated(passportSchema, {
      ...mutate(structuredClone(current)),
      id,
      schemaVersion: current.schemaVersion,
      createdAt: current.createdAt,
      updatedAt: at,
      revision: current.revision + 1,
      timeline: [
        ...current.timeline,
        { id: crypto.randomUUID(), at, ...event },
      ],
    });
    await db.repairs.put(next);
    if (image === null) await db.repairImages.delete(id);
    else if (image) await db.repairImages.put({ ...image, repairId: id });
    return next;
  });
}
