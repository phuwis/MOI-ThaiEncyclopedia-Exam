import { certificateTemplateSchema } from "@exam/core";
import { PageHeader } from "@/components/dashboard/page-header";
import { RoundForm } from "@/components/dashboard/round-form";
import { toLocalInput } from "@/lib/datetime";
import { requireAdmin } from "@/lib/session";

export default async function NewRoundPage() {
  await requireAdmin("manageExams");
  const year = new Date().getFullYear() + 544;
  return (
    <>
      <PageHeader title="สร้างรอบสอบใหม่" />
      <RoundForm
        values={{
          year,
          slug: String(year),
          title: `สารานุกรมไทย ประจำปี ${year}`,
          description: "",
          status: "DRAFT",
          opensAt: toLocalInput(new Date(`${year - 543}-01-01T00:00:00+07:00`)),
          closesAt: toLocalInput(new Date(`${year - 543}-12-31T23:59:00+07:00`)),
          questionCount: 20,
          passPercent: 60,
          timeLimitMinutes: 30,
          maxAttempts: null,
          cooldownMinutes: 0,
          shuffleChoices: true,
          showAnswers: false,
          requireContent: false,
          certificate: certificateTemplateSchema.parse({}),
        }}
      />
    </>
  );
}
