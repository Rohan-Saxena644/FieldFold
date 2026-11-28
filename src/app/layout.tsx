import type { Metadata } from "next";
import { Shell } from "@/components/layout/shell";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "FieldFold — Give broken things a second life",
    template: "%s · FieldFold",
  },
  description:
    "A private repair workbench. Validate genuine on-device and cloud inference, with an explicit privacy boundary.",
};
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
