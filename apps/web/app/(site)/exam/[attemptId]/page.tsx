import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { questionSnapshotSchema, toPublicQuestion } from "@exam/core";
import { ExamRunner } from "@/components/exam/exam-runner";
import { getOwnAttempt } from "@/lib/exam";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "กำลังทำแบบทดสอบ" };
export const dynamic = "force-dynamic";

export default async function AttemptPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const examinee = await requireExaminee({ callbackUrl: `/exam/${attemptId}` });
  const attempt = await getOwnAttempt(attemptId, examinee.id);
  if (!attempt) notFound();
  if (attempt.status !== "IN_PROGRESS") redirect(`/exam/${attempt.id}/result`);

  // ส่งให้ client เฉพาะคำถาม/ตัวเลือก ไม่มีเฉลย
  const questions = attempt.items.map((it) =>
    toPublicQuestion(it.order, questionSnapshotSchema.parse(it.snapshot), it.choiceOrder, it.selectedChoiceId),
  );

  return (
    <ExamRunner
      attemptId={attempt.id}
      roundTitle={attempt.round.title}
      questions={questions}
      expiresAt={attempt.expiresAt?.toISOString() ?? null}
      serverNow={new Date().toISOString()}
    />
  );
}
