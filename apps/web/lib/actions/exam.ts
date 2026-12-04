"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@exam/db";
import { getRequiredContentProgress } from "@/lib/content-progress";
import { deviceFromUA, track } from "@/lib/events";
import { ExamError, finalizeAttempt, getStartCheck, saveAnswer, startAttempt } from "@/lib/exam";
import { getCurrentRound } from "@/lib/rounds";
import { requireExaminee } from "@/lib/session";

export async function startExamAction() {
  const examinee = await requireExaminee({ callbackUrl: "/exam" });
  const round = await getCurrentRound();
  if (!round) redirect("/exam");

  const progress = round.requireContent ? await getRequiredContentProgress(round.id, examinee.id) : null;
  const { check } = await getStartCheck(examinee, round, progress?.completed ?? true);
  if (!check.ok) redirect(`/exam?error=${encodeURIComponent(check.message)}`);

  let attemptId: string;
  try {
    const device = deviceFromUA((await headers()).get("user-agent"));
    const attempt = await startAttempt(examinee, round, device);
    attemptId = attempt.id;
    if (!(check.ok && check.resumeAttempt)) {
      await track("EXAM_START", { examineeId: examinee.id, roundId: round.id, meta: { attemptId } });
    }
  } catch (e) {
    const msg = e instanceof ExamError ? e.message : "เริ่มสอบไม่สำเร็จ กรุณาลองใหม่";
    if (!(e instanceof ExamError)) console.error(e);
    redirect(`/exam?error=${encodeURIComponent(msg)}`);
  }
  redirect(`/exam/${attemptId}`);
}

const answerSchema = z.object({
  attemptId: z.string().min(1),
  order: z.number().int().min(1),
  choiceId: z.string().nullable(),
  timeSpentMs: z.number().int().min(0),
});

export async function saveAnswerAction(input: z.infer<typeof answerSchema>): Promise<{ ok: true } | { ok: false; error: string; closed?: boolean }> {
  const examinee = await requireExaminee();
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  try {
    await saveAnswer({ ...parsed.data, examineeId: examinee.id });
    return { ok: true };
  } catch (e) {
    if (e instanceof ExamError) return { ok: false, error: e.message, closed: true };
    console.error(e);
    return { ok: false, error: "บันทึกคำตอบไม่สำเร็จ" };
  }
}

export async function submitExamAction(attemptId: string) {
  const examinee = await requireExaminee();
  const attempt = await prisma.attempt.findFirst({ where: { id: attemptId, examineeId: examinee.id }, select: { id: true } });
  if (!attempt) redirect("/exam");
  await finalizeAttempt(attempt.id, "SUBMITTED");
  redirect(`/exam/${attempt.id}/result`);
}
