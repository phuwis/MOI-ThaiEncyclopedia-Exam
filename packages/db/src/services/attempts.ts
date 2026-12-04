/**
 * ตรวจคะแนน + ออกเกียรติบัตร — ใช้ร่วมกันระหว่างเว็บ (ตอนกดส่ง) และ worker (ตอนหมดเวลา)
 */
import {
  certificateDisplayName,
  formatCertificateNumber,
  gradeAttempt,
  questionSnapshotSchema,
  randomCode,
} from "@exam/core";
import type { Prisma } from "../generated/prisma/client";
import { prisma } from "../index";

/** ออกเกียรติบัตรใน transaction — เลขที่เรียงต่อกันต่อรอบ, 1 คน 1 ใบต่อรอบ */
export async function issueCertificate(
  tx: Prisma.TransactionClient,
  input: {
    attemptId: string;
    roundId: string;
    roundYear: number;
    examinee: { id: string; title: string | null; firstName: string; lastName: string };
  },
) {
  const existing = await tx.certificate.findUnique({
    where: { examineeId_roundId: { examineeId: input.examinee.id, roundId: input.roundId } },
  });
  if (existing) return existing;

  // upsert + increment ล็อกแถวตัวนับ กันเลขซ้ำเมื่อหลายคนผ่านพร้อมกัน
  const counter = await tx.certificateCounter.upsert({
    where: { roundId: input.roundId },
    create: { roundId: input.roundId, value: 1 },
    update: { value: { increment: 1 } },
  });

  return tx.certificate.create({
    data: {
      number: formatCertificateNumber(input.roundYear, counter.value),
      verifyCode: randomCode(10),
      examineeId: input.examinee.id,
      roundId: input.roundId,
      attemptId: input.attemptId,
      displayName: certificateDisplayName(input.examinee),
    },
  });
}

/**
 * ปิดการสอบ: ตรวจคะแนนจาก snapshot แล้วออกเกียรติบัตรถ้าผ่าน
 * ใช้ updateMany + เงื่อนไข status กันส่งซ้ำพร้อมกัน (เช่น กดส่งพร้อมกับ worker หมดเวลา)
 */
export async function finalizeAttempt(attemptId: string, status: "SUBMITTED" | "EXPIRED" = "SUBMITTED") {
  return prisma.$transaction(async (tx) => {
    const attempt = await tx.attempt.findUniqueOrThrow({
      where: { id: attemptId },
      include: { items: true, round: true, examinee: true },
    });
    if (attempt.status !== "IN_PROGRESS") return attempt;

    const items = attempt.items.map((it) => ({
      id: it.id,
      order: it.order,
      snapshot: questionSnapshotSchema.parse(it.snapshot),
      selectedChoiceId: it.selectedChoiceId,
    }));
    const result = gradeAttempt(items, attempt.round.passPercent);

    const locked = await tx.attempt.updateMany({
      where: { id: attemptId, status: "IN_PROGRESS" },
      data: { status, submittedAt: new Date(), score: result.score, percent: result.percent, passed: result.passed },
    });
    if (locked.count === 0) return attempt;

    for (const g of result.items) {
      const it = items.find((i) => i.order === g.order)!;
      await tx.attemptItem.update({ where: { id: it.id }, data: { isCorrect: g.isCorrect } });
    }

    if (result.passed) {
      await issueCertificate(tx, { attemptId, roundId: attempt.roundId, roundYear: attempt.round.year, examinee: attempt.examinee });
      await tx.event.create({ data: { type: "CERT_ISSUE", examineeId: attempt.examineeId, roundId: attempt.roundId } });
    }
    await tx.event.create({
      data: {
        type: "EXAM_SUBMIT",
        examineeId: attempt.examineeId,
        roundId: attempt.roundId,
        meta: { percent: result.percent, passed: result.passed, auto: status === "EXPIRED" },
      },
    });
    return tx.attempt.findUniqueOrThrow({ where: { id: attemptId } });
  });
}

/** วินาทีเผื่อเน็ตช้า หลังหมดเวลายังรับคำตอบได้ */
export const SUBMIT_GRACE_MS = 15_000;

/** ส่งให้อัตโนมัติทุก attempt ที่หมดเวลาแล้ว (worker เรียกทุกนาที) */
export async function expireOverdueAttempts(limit = 500) {
  const overdue = await prisma.attempt.findMany({
    where: { status: "IN_PROGRESS", expiresAt: { lt: new Date(Date.now() - SUBMIT_GRACE_MS) } },
    select: { id: true },
    take: limit,
  });
  for (const a of overdue) await finalizeAttempt(a.id, "EXPIRED");
  return overdue.length;
}
