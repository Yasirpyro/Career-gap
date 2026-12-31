import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GapLoom | CV evidence and job readiness",
    template: "%s | GapLoom",
  },
  description:
    "Compare your CV with a job, review evidence for each requirement, and build a focused improvement plan.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
