import { prisma } from "@exam/db";
import { expireOverdueAttempts } from "@exam/db/services";

/** ทุกนาที: ส่งข้อสอบที่หมดเวลาแต่ผู้สอบปิดหน้าไปก่อน (ให้ได้ผล/เกียรติบัตรแม้ไม่กลับมา) */
export async function expireAttemptsJob() {
  const n = await expireOverdueAttempts();
  if (n) console.log(`[expire-attempts] ส่งอัตโนมัติ ${n} รายการ`);
  return n;
}

/** ทุกวัน: ลบ event สถิติที่เก่ากว่าระยะเก็บรักษา (PDPA: เก็บเท่าที่จำเป็น) */
export async function purgeEventsJob() {
  const days = Number(process.env.EVENT_RETENTION_DAYS ?? 730);
  const before = new Date(Date.now() - days * 86_400_000);
  const { count } = await prisma.event.deleteMany({ where: { createdAt: { lt: before } } });
  if (count) console.log(`[purge-events] ลบ ${count} รายการที่เก่ากว่า ${days} วัน`);
  return count;
}

export const JOBS = {
  "expire-attempts": { run: expireAttemptsJob, every: 60_000 },
  "purge-events": { run: purgeEventsJob, every: 24 * 60 * 60_000 },
} as const;
export type JobName = keyof typeof JOBS;
