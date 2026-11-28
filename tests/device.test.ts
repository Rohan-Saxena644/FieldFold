import { afterEach, describe, expect, it, vi } from "vitest";
import { checkDevice, deviceOptions } from "@/lib/ai/device";
afterEach(() => vi.unstubAllGlobals());
describe("non-downloading browser capability checks", () => {
  it("handles absent Prompt API gracefully", async () => {
    vi.stubGlobal("window", { isSecureContext: true });
    vi.stubGlobal("LanguageModel", undefined);
    expect((await checkDevice()).state).toBe("unsupported");
  });
  it.each(["available", "downloadable", "downloading", "unavailable"])(
    "reports %s with matching image options",
    async (state) => {
      const availability = vi.fn().mockResolvedValue(state);
      vi.stubGlobal("window", { isSecureContext: true });
      vi.stubGlobal("LanguageModel", { availability });
      expect((await checkDevice(true)).state).toBe(state);
      expect(availability).toHaveBeenCalledWith(deviceOptions(true));
    },
  );
  it("does not mistake failed readiness for a ready model", async () => {
    vi.stubGlobal("window", { isSecureContext: true });
    vi.stubGlobal("LanguageModel", {
      availability: vi.fn().mockRejectedValue(new Error("failed")),
    });
    expect((await checkDevice()).state).toBe("failed");
  });
});
