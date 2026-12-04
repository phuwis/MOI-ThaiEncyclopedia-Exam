import { prisma } from "@exam/db";
import { PageHeader } from "@/components/dashboard/page-header";
import { QuestionForm } from "@/components/dashboard/question-form";
import { resolveRound } from "@/lib/dashboard-round";
import { requireAdmin } from "@/lib/session";

export default async function NewQuestionPage({ searchParams }: { searchParams: Promise<{ round?: string }> }) {
  await requireAdmin("manageExams");
  const { round } = await resolveRound((await searchParams).round);
  if (!round) return null;
  const count = await prisma.question.count({ where: { roundId: round.id } });
  return (
    <>
      <PageHeader title="เพิ่มข้อสอบ" description={round.title} />
      <QuestionForm
        values={{ roundId: round.id, code: `Q${String(count + 1).padStart(3, "0")}`, text: "", category: "", explanation: "", imageUrl: "", active: true, choices: ["", "", "", ""], correct: 0 }}
      />
    </>
  );
}
