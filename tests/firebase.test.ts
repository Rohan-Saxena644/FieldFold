import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({
  initApp: vi.fn(),
  initCheck: vi.fn(),
  ai: vi.fn(),
  token: vi.fn(),
  status: {
    firebase: true,
    appCheck: true,
    model: "test-model" as string | null,
  },
}));
vi.mock("firebase/app", () => ({
  getApps: () => [],
  initializeApp: mock.initApp,
}));
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: mock.initCheck,
  getToken: mock.token,
  ReCaptchaEnterpriseProvider: class {},
}));
vi.mock("firebase/ai", () => ({ getAI: mock.ai, GoogleAIBackend: class {} }));
vi.mock("@/lib/firebase/config", () => ({
  setupStatus: () => mock.status,
  clientConfig: () => ({ projectId: "test" }),
}));
beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubGlobal("window", { location: { hostname: "localhost" } });
  vi.stubGlobal("__fieldfoldFirebase", undefined);
  mock.status = { firebase: true, appCheck: true, model: "test-model" };
  mock.initApp.mockImplementation((_config, name) => ({ name }));
  mock.ai.mockImplementation((app) => ({ app }));
  mock.initCheck.mockReturnValue({});
  mock.token.mockResolvedValue({ token: "synthetic-test-token" });
});
afterEach(() => vi.unstubAllGlobals());
describe("Firebase initialization with test doubles", () => {
  it("initializes an attested cloud app for contributions without requiring a model or initializing AI", async () => {
    mock.status.model = null;
    const { firebaseCloudApp, verifyAppCheck } =
      await import("@/lib/firebase/client");
    expect(firebaseCloudApp().name).toBe("fieldfold-cloud");
    await verifyAppCheck();
    expect(mock.initCheck).toHaveBeenCalledOnce();
    expect(mock.ai).not.toHaveBeenCalled();
    expect(mock.token).toHaveBeenCalledOnce();
  });
  it("reuses local AI without loading App Check", async () => {
    const { firebaseAI } = await import("@/lib/firebase/client");
    expect(firebaseAI(false)).toBe(firebaseAI(false));
    expect(mock.initCheck).not.toHaveBeenCalled();
    expect(mock.ai).toHaveBeenCalledOnce();
  });
  it("initializes cloud App Check before cloud AI even after local use", async () => {
    const { firebaseAI, verifyAppCheck } =
      await import("@/lib/firebase/client");
    firebaseAI(false);
    const cloud = firebaseAI(true);
    expect(firebaseAI(true)).toBe(cloud);
    expect(mock.initCheck).toHaveBeenCalledOnce();
    expect(mock.initCheck.mock.invocationCallOrder[0]).toBeLessThan(
      mock.ai.mock.invocationCallOrder[1]!,
    );
    expect(mock.ai.mock.calls[1]![0].name).toBe("fieldfold-cloud");
    await verifyAppCheck();
    expect(mock.token).toHaveBeenCalledOnce();
  });
  it("returns a recoverable setup error when config is missing", async () => {
    mock.status.firebase = false;
    const { firebaseAI } = await import("@/lib/firebase/client");
    expect(() => firebaseAI(false)).toThrow("not configured");
    expect(mock.initApp).not.toHaveBeenCalled();
  });
  it("allows local setup but rejects cloud without App Check config", async () => {
    mock.status.appCheck = false;
    const { firebaseAI } = await import("@/lib/firebase/client");
    expect(() => firebaseAI(false)).not.toThrow();
    expect(() => firebaseAI(true)).toThrow("App Check requires");
  });
  it("handles attestation rejection without surfacing provider text", async () => {
    mock.token.mockRejectedValue(new Error("private debug token"));
    const { firebaseAI, verifyAppCheck } =
      await import("@/lib/firebase/client");
    firebaseAI(true);
    await expect(verifyAppCheck()).rejects.toThrow(
      "App Check attestation was rejected",
    );
  });
  it("guards server-side initialization", async () => {
    vi.stubGlobal("window", undefined);
    const { firebaseAI } = await import("@/lib/firebase/client");
    expect(() => firebaseAI(false)).toThrow("not exposed");
    expect(mock.initApp).not.toHaveBeenCalled();
  });
});
