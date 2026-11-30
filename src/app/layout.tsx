import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/layout/shell";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "FieldFold — Give broken things a second life",
    template: "%s · FieldFold",
  },
  description:
    "Your private repair field journal. Capture observations, keep repair passports and continue offline.",
};
export const viewport: Viewport = { themeColor: "#184b3a" };
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
