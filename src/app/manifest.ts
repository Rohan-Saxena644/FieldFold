import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FieldFold — Repair field journal",
    short_name: "FieldFold",
    description:
      "Private repair passports, observations and photographs. Keep learning from the things you fix.",
    start_url: "/repairs",
    scope: "/",
    display: "standalone",
    background_color: "#f5f3ec",
    theme_color: "#184b3a",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
