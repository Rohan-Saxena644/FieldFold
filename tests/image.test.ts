import { describe, expect, it } from "vitest";
import { MAX_IMAGE_BYTES, validateImageFile } from "@/lib/ai/image";
describe("image validation before local decode", () => {
  it("accepts JPEG and PNG signatures", async () => {
    await expect(
      validateImageFile(
        new File([new Uint8Array([255, 216, 255, 224])], "a.jpg", {
          type: "image/jpeg",
        }),
      ),
    ).resolves.toBeUndefined();
    await expect(
      validateImageFile(
        new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], "a.png", {
          type: "image/png",
        }),
      ),
    ).resolves.toBeUndefined();
  });
  it("rejects spoofed extensions and MIME types", async () => {
    await expect(
      validateImageFile(
        new File(["not a PNG"], "a.png", { type: "image/png" }),
      ),
    ).rejects.toThrow();
    await expect(
      validateImageFile(
        new File(["<svg/>"], "a.jpg", { type: "image/svg+xml" }),
      ),
    ).rejects.toThrow();
  });
  it("rejects oversized and empty files", async () => {
    await expect(
      validateImageFile(
        new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], "a.jpg", {
          type: "image/jpeg",
        }),
      ),
    ).rejects.toThrow();
    await expect(
      validateImageFile(new File([], "a.jpg", { type: "image/jpeg" })),
    ).rejects.toThrow();
  });
});
