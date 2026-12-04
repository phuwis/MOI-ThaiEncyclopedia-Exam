import { PageHeader } from "@/components/dashboard/page-header";
import { ImportForm } from "@/components/dashboard/import-form";
import { resolveRound } from "@/lib/dashboard-round";
import { requireAdmin } from "@/lib/session";

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ round?: string }> }) {
  await requireAdmin("manageExams");
  const { round } = await resolveRound((await searchParams).round);
  if (!round) return null;
  return (
    <>
      <PageHeader title="นำเข้าข้อสอบจาก Excel" description={round.title} />
      <ImportForm roundId={round.id} />
    </>
  );
}
