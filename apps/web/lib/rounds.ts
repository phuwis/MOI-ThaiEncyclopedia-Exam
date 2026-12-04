import "server-only";
import { cache } from "react";
import { prisma } from "@exam/db";

/**
 * รอบสอบปัจจุบัน: รอบที่เผยแพร่และอยู่ในช่วงเปิดสอบ
 * ถ้าไม่มี ใช้รอบที่เผยแพร่ล่าสุด (เช่น ช่วงก่อนเปิด/หลังปิด)
 */
export const getCurrentRound = cache(async () => {
  const now = new Date();
  const open = await prisma.examRound.findFirst({
    where: { status: "PUBLISHED", opensAt: { lte: now }, closesAt: { gte: now } },
    orderBy: { opensAt: "desc" },
  });
  if (open) return open;
  return prisma.examRound.findFirst({ where: { status: "PUBLISHED" }, orderBy: { year: "desc" } });
});

export function roundState(round: { opensAt: Date; closesAt: Date }, now = new Date()) {
  if (now < round.opensAt) return "upcoming" as const;
  if (now > round.closesAt) return "closed" as const;
  return "open" as const;
}
