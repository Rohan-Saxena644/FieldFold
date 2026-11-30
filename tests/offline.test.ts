import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const source = readFileSync(
  new URL("../src/lib/offline/worker.js", import.meta.url),
  "utf8",
);
function worker() {
  const handlers: Record<string, (event: unknown) => void> = {};
  const origin = "https://fieldfold.test";
  const cacheName = "fieldfold-shell-current";
  const responses = new Map<string, Response>([
    ["/repairs/workspace", new Response("cached shell")],
    ["/evidence", new Response("cached evidence shell")],
    ["/observatory", new Response("cached observatory shell")],
    ["/_next/static/test.js", new Response("cached script")],
  ]);
  const cache = {
    addAll: vi.fn().mockResolvedValue(undefined),
    match: vi.fn(async (url: string) => responses.get(url)),
  };
  const caches = {
    open: vi.fn().mockResolvedValue(cache),
    keys: vi
      .fn()
      .mockResolvedValue([cacheName, "fieldfold-shell-old", "another-app"]),
    delete: vi.fn().mockResolvedValue(true),
  };
  const fetch = vi.fn().mockResolvedValue(new Response("network"));
  const self = {
    location: { origin },
    __FIELDFOLD_SHELL__: {
      cacheName,
      assets: ["/_next/static/test.js"],
      routes: [
        "/repairs/workspace",
        "/repairs/new",
        "/evidence",
        "/observatory",
      ],
    },
    addEventListener: (name: string, handler: (event: unknown) => void) => {
      handlers[name] = handler;
    },
    clients: { claim: vi.fn().mockResolvedValue(undefined) },
  };
  runInNewContext(source, {
    self,
    caches,
    fetch,
    URL,
    Response,
    Request: class extends Request {
      constructor(url: string, init?: RequestInit) {
        super(new URL(url, origin), init);
      }
    },
  });
  function request(
    path: string,
    method = "GET",
    mode = "navigate",
    rsc = false,
  ) {
    let result: Promise<Response> | undefined;
    handlers.fetch!({
      request: {
        url: new URL(path, origin).href,
        method,
        mode,
        headers: new Headers(rsc ? { RSC: "1" } : {}),
      },
      respondWith: (promise: Promise<Response>) => {
        result = promise;
      },
    });
    return result;
  }
  function lifecycle(name: string) {
    let result: Promise<unknown> | undefined;
    handlers[name]!({
      waitUntil: (promise: Promise<unknown>) => {
        result = promise;
      },
    });
    return result!;
  }
  return { cache, caches, self, fetch, request, lifecycle };
}
describe("service worker policy in a VM (not a browser/offline certification)", () => {
  it("installs only declared shell routes and static assets", async () => {
    const w = worker();
    await w.lifecycle("install");
    const requests = w.cache.addAll.mock.calls[0]![0] as Request[];
    expect(requests.map((r) => new URL(r.url).pathname)).toEqual([
      "/repairs/workspace",
      "/repairs/new",
      "/evidence",
      "/observatory",
      "/_next/static/test.js",
    ]);
  });
  it("fails installation atomically and leaves the prior version intact", async () => {
    const w = worker();
    w.cache.addAll.mockRejectedValueOnce(new Error("offline"));
    await expect(w.lifecycle("install")).rejects.toThrow("offline");
    expect(w.caches.delete).toHaveBeenCalledExactlyOnceWith(
      "fieldfold-shell-current",
    );
  });
  it("only removes old FieldFold caches on activation", async () => {
    const w = worker();
    await w.lifecycle("activate");
    expect(w.caches.delete).toHaveBeenCalledExactlyOnceWith(
      "fieldfold-shell-old",
    );
    expect(w.self.clients.claim).toHaveBeenCalledOnce();
  });
  it("serves the cached workspace without contacting a server", async () => {
    const w = worker();
    const response = await w.request("/repairs/workspace#private-id");
    expect(await response?.text()).toBe("cached shell");
    expect(w.fetch).not.toHaveBeenCalled();
    expect(w.cache.match).toHaveBeenCalledWith("/repairs/workspace");
  });
  it("serves only known compiled static assets", async () => {
    const w = worker();
    const response = await w.request(
      "/_next/static/test.js?build=1",
      "GET",
      "cors",
    );
    expect(await response?.text()).toBe("cached script");
    expect(
      w.request("/_next/static/unknown.js", "GET", "cors"),
    ).toBeUndefined();
  });
  it("serves Phase 3 shells offline and never intercepts Firestore contributions", async () => {
    const w = worker();
    expect(await (await w.request("/evidence"))?.text()).toBe(
      "cached evidence shell",
    );
    expect(await (await w.request("/observatory"))?.text()).toBe(
      "cached observatory shell",
    );
    expect(w.fetch).not.toHaveBeenCalled();
    expect(
      w.request(
        "https://firestore.googleapis.com/v1/projects/test/databases/(default)/documents:commit",
        "POST",
        "cors",
      ),
    ).toBeUndefined();
  });
  it("never intercepts cloud inference, POSTs, private image URLs or RSC requests", () => {
    const w = worker();
    expect(
      w.request("https://firebase.googleapis.com/request", "GET"),
    ).toBeUndefined();
    expect(w.request("/repairs/new", "POST")).toBeUndefined();
    expect(w.request("/private-photo.jpg", "GET", "cors")).toBeUndefined();
    expect(
      w.request("/repairs/workspace?_rsc=1", "GET", "cors", true),
    ).toBeUndefined();
    expect(w.caches.open).not.toHaveBeenCalled();
  });
  it("returns an honest failure when cached files are missing offline", async () => {
    const w = worker();
    w.fetch.mockRejectedValueOnce(new Error("offline"));
    const response = await w.request("/repairs/new");
    expect(response?.status).toBe(503);
    expect(await response?.text()).toContain("offline files are incomplete");
    expect(w.cache.addAll).not.toHaveBeenCalled();
  });
});
