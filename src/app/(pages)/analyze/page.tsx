import { SiteShell } from "@/components/site-shell";
import { InputForm } from "@/components/input-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Analyze your CV and job fit",
  robots: { index: false, follow: true },
};

export default function AnalyzePage() {
  return (
    <SiteShell active="analyze">
      <InputForm />
    </SiteShell>
  );
}
