import { SavedReports } from "@/components/saved-reports";
import { SiteShell } from "@/components/site-shell";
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
