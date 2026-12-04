import "server-only";
import { checkCanStart, computeExpiresAt, pickQuestions, shuffle, type QuestionSnapshot } from "@exam/core";
import { prisma, type Attempt, type ExamRound, type Examinee } from "@exam/db";
import { finalizeAttempt, SUBMIT_GRACE_MS as GRACE_MS } from "@exam/db/services";

export class ExamError extends Error {}

export async function getStartCheck(examinee: Examinee, round: ExamRound, contentCompleted = true) {
  const attempts = await prisma.attempt.findMany({
    where: { examineeId: examinee.id, roundId: round.id },
    select: { status: true, passed: true, startedAt: true, submittedAt: true, expiresAt: true, id: true },
    orderBy: { startedAt: "desc" },
  });
  const check = checkCanStart({
    round,
    attempts,
    now: new Date(),
    contentCompleted,
    suspended: examinee.status === "SUSPENDED",
  });
  const active = attempts.find((a) => a.status === "IN_PROGRESS" && (!a.expiresAt || a.expiresAt > new Date()));
  return { check, attempts, activeAttemptId: active?.id ?? null };
}

/** เริ่มสอบ (หรือคืน attempt ที่ค้างอยู่) */
export async function startAttempt(examinee: Examinee, round: ExamRound, device: string): Promise<Attempt> {
  const { check, activeAttemptId } = await getStartCheck(examinee, round);
  if (check.ok && check.resumeAttempt && activeAttemptId) {
    return prisma.attempt.findUniqueOrThrow({ where: { id: activeAttemptId } });
  }
  if (!check.ok) throw new ExamError(check.message);

  const pool = await prisma.question.findMany({
    where: { roundId: round.id, active: true },
    include: { choices: { orderBy: { order: "asc" } } },
  });
  if (pool.length === 0) throw new ExamError("รอบสอบนี้ยังไม่มีข้อสอบ");

  const picked = pickQuestions(pool, round.questionCount);
  const startedAt = new Date();

  return prisma.attempt.create({
    data: {
      examineeId: examinee.id,
      roundId: round.id,
      startedAt,
      expiresAt: computeExpiresAt(startedAt, round.timeLimitMinutes, round.closesAt),
      total: picked.length,
      device,
      items: {
        create: picked.map((q, i) => {
          const snapshot: QuestionSnapshot = {
            questionId: q.id,
            code: q.code,
            version: q.version,
            text: q.text,
            imageUrl: q.imageUrl,
            explanation: q.explanation,
            category: q.category,
            choices: q.choices.map((c) => ({ id: c.id, text: c.text, isCorrect: c.isCorrect })),
          };
          const ids = q.choices.map((c) => c.id);
          return {
            questionId: q.id,
            order: i + 1,
            snapshot,
            choiceOrder: round.shuffleChoices ? shuffle(ids) : ids,
          };
        }),
      },
    },
  });
}

/** โหลด attempt ของผู้สอบคนนี้เท่านั้น */
export async function getOwnAttempt(attemptId: string, examineeId: string) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: attemptId, examineeId },
    include: { items: { orderBy: { order: "asc" } }, round: true, certificate: true },
  });
  if (!attempt) return null;
  // หมดเวลาแล้วแต่ยังไม่ได้ส่ง → ส่งให้อัตโนมัติ
  if (attempt.status === "IN_PROGRESS" && attempt.expiresAt && attempt.expiresAt.getTime() + GRACE_MS < Date.now()) {
    await finalizeAttempt(attempt.id, "EXPIRED");
    return getOwnAttempt(attemptId, examineeId);
  }
  return attempt;
}

export async function saveAnswer(input: {
  attemptId: string;
  examineeId: string;
  order: number;
  choiceId: string | null;
  timeSpentMs: number;
}) {
  const attempt = await prisma.attempt.findFirst({
    where: { id: input.attemptId, examineeId: input.examineeId },
    select: { status: true, expiresAt: true },
  });
  if (!attempt) throw new ExamError("ไม่พบการสอบ");
  if (attempt.status !== "IN_PROGRESS") throw new ExamError("การสอบนี้ส่งแล้ว");
  if (attempt.expiresAt && attempt.expiresAt.getTime() + GRACE_MS < Date.now()) throw new ExamError("หมดเวลาสอบแล้ว");

  const item = await prisma.attemptItem.findUnique({
    where: { attemptId_order: { attemptId: input.attemptId, order: input.order } },
  });
  if (!item) throw new ExamError("ไม่พบข้อสอบข้อนี้");
  if (input.choiceId && !item.choiceOrder.includes(input.choiceId)) throw new ExamError("ตัวเลือกไม่ถูกต้อง");

  await prisma.attemptItem.update({
    where: { id: item.id },
    data: {
      selectedChoiceId: input.choiceId,
      answeredAt: new Date(),
      timeSpentMs: { increment: Math.max(0, Math.min(input.timeSpentMs, 30 * 60_000)) },
    },
  });
}

export { finalizeAttempt } from "@exam/db/services";
