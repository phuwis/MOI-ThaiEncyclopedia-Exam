import { notFound } from "next/navigation";
import { prisma } from "@exam/db";
import { PageHeader } from "@/components/dashboard/page-header";
import { QuestionForm } from "@/components/dashboard/question-form";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manageExams");
  const q = await prisma.question.findUnique({
    where: { id: (await params).id },
    include: { choices: { orderBy: { order: "asc" } }, round: { select: { title: true } }, _count: { select: { items: true } } },
  });
  if (!q) notFound();
  return (
    <>
      <PageHeader title={`แก้ไขข้อ ${q.code}`} description={`${q.round.title} · เวอร์ชัน ${q.version}`} />
      <QuestionForm
        usedCount={q._count.items}
        values={{
          id: q.id,
          roundId: q.roundId,
          code: q.code,
          text: q.text,
          category: q.category ?? "",
          explanation: q.explanation ?? "",
          imageUrl: q.imageUrl ?? "",
          active: q.active,
          choices: q.choices.map((c) => c.text),
          correct: Math.max(0, q.choices.findIndex((c) => c.isCorrect)),
        }}
      />
    </>
  );
}
