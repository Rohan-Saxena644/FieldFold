import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

// No network access. Pass a separately downloaded, pinned source CSV.
const path = process.argv[2];
if (!path)
  throw new Error("Usage: npm run verify:evidence -- /path/to/source.csv");
const manifest = JSON.parse(
  await readFile("src/data/ora/manifest.json", "utf8"),
);
const records = JSON.parse(await readFile("src/data/ora/records.json", "utf8"));
for (const [file, expected] of [
  ["upstream-tableschema.json", manifest.schemaSha256],
  ["UPSTREAM-README.md", manifest.readmeSha256],
]) {
  assert.equal(
    createHash("sha256")
      .update(await readFile(`src/data/ora/${file}`))
      .digest("hex"),
    expected,
  );
}
const raw = await readFile(path);
assert.equal(raw.length, manifest.sourceBytes);
assert.equal(createHash("sha256").update(raw).digest("hex"), manifest.sha256);
function* parseCsv(text) {
  let row = [],
    cell = "",
    quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (c === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      yield row;
      row = [];
      cell = "";
    } else cell += c;
  }
  assert.equal(quoted, false, "Unclosed CSV quote");
  if (cell || row.length) {
    row.push(cell);
    yield row;
  }
}
const iterator = parseCsv(raw.toString("utf8"));
const header = iterator.next().value;
const selected = new Map(records.map((r) => [r.source.id, r]));
assert.equal(selected.size, records.length);
let count = 0,
  verified = 0;
for (const row of iterator) {
  count++;
  const source = Object.fromEntries(header.map((key, i) => [key, row[i]]));
  const record = selected.get(source.id);
  if (!record) continue;
  assert.equal(count, record.sourceRow);
  for (const [key, value] of Object.entries(record.source))
    assert.equal(source[key], value, `${source.id}.${key}`);
  verified++;
}
assert.equal(count, manifest.sourceRecordCount);
assert.equal(verified, records.length);
console.log(
  `Verified source SHA-256, ${count} source records, and all ${verified} curated record projections.`,
);
