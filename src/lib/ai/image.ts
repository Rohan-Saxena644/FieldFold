import { InferenceError } from "./errors";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export interface LocalImage {
  mimeType: "image/jpeg";
  data: string;
  width: number;
  height: number;
}
export async function validateImageFile(file: File): Promise<void> {
  if (
    !["image/jpeg", "image/png"].includes(file.type) ||
    file.size === 0 ||
    file.size > MAX_IMAGE_BYTES
  )
    throw new InferenceError("invalid-input");
  const b = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every(
    (value, i) => b[i] === value,
  );
  if (
    (file.type === "image/jpeg" && !jpeg) ||
    (file.type === "image/png" && !png)
  )
    throw new InferenceError("invalid-input");
}
export async function prepareLocalImage(file: File): Promise<LocalImage> {
  await validateImageFile(file);
  try {
    const bitmap = await createImageBitmap(file);
    try {
      if (bitmap.width * bitmap.height > 40_000_000)
        throw new InferenceError("invalid-input");
      const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new InferenceError("invalid-input");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/jpeg", 0.82).split(",")[1];
      if (!data || data.length > 3_000_000)
        throw new InferenceError("invalid-input");
      return {
        mimeType: "image/jpeg",
        data,
        width: canvas.width,
        height: canvas.height,
      };
    } finally {
      bitmap.close();
    }
  } catch {
    throw new InferenceError("invalid-input");
  }
}
