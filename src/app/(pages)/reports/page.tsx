import { SavedReports } from "@/components/saved-reports";
import { SiteShell } from "@/components/site-shell";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your saved reports",
  robots: { index: false, follow: true },
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return (
    <SiteShell active="reports">
      <SavedReports reportId={id} />
    </SiteShell>
  );
}
