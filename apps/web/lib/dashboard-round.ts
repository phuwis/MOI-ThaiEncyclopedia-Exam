import "server-only";
import { prisma } from "@exam/db";

/** รอบที่เลือกใน dashboard (?round=) หรือรอบล่าสุด */
export async function resolveRound(roundId?: string) {
  const rounds = await prisma.examRound.findMany({ orderBy: { year: "desc" }, select: { id: true, title: true, year: true, opensAt: true, closesAt: true, passPercent: true } });
  const round = rounds.find((r) => r.id === roundId) ?? rounds[0] ?? null;
  return { rounds, round };
}
