import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const children = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? files(join(directory, entry.name))
        : [join(directory, entry.name)],
    ),
  );
  return children.flat();
}
const buildId = (await readFile(".next/BUILD_ID", "utf8")).trim();
const source = await readFile("src/lib/offline/worker.js", "utf8");
const routes = [
  "/",
  "/repairs",
  "/repairs/new",
  "/repairs/workspace",
  "/lab",
  "/privacy",
  "/evidence",
  "/observatory",
];
const chunks = (await files(".next/static"))
  .filter((path) => /\.(js|css|woff2?)$/.test(path))
  .map((path) => `/${path.replace(/^\.next\//, "_next/")}`);
const assets = [
  ...chunks,
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icon.svg",
];
const version = createHash("sha256")
  .update(buildId + source + JSON.stringify(assets))
  .digest("hex")
  .slice(0, 16);
const config = { cacheName: `fieldfold-shell-${version}`, routes, assets };
await writeFile(
  "public/sw.js",
  `self.__FIELDFOLD_SHELL__ = ${JSON.stringify(config)};\n${source}`,
);
console.log(
  `Offline worker prepared: ${routes.length} application routes, ${assets.length} static assets. Browser installation remains required.`,
);
