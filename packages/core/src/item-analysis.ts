/**
 * Item analysis แบบคลาสสิก (Classical Test Theory)
 * - difficulty (p): สัดส่วนคนตอบถูก 0–1 (ต่ำ = ยาก)
 * - discrimination (D): p กลุ่มสูง 27% − p กลุ่มต่ำ 27% (ควร ≥ 0.2)
 * - distractor: ตัวเลือกผิดที่ไม่มีใครเลือกเลย = ตัวลวงไม่ทำงาน
 */

export type ItemResponse = {
  attemptId: string;
  questionId: string;
  selectedChoiceId: string | null;
  isCorrect: boolean;
  timeSpentMs: number;
};

export type ItemStat = {
  questionId: string;
  responses: number;
  correct: number;
  difficulty: number;
  discrimination: number | null;
  blankRate: number;
  medianTimeMs: number;
  choiceCounts: Record<string, number>;
  flag: "too_hard" | "too_easy" | "low_discrimination" | null;
};

/** เกณฑ์แจ้งเตือนข้อสอบ (ต้องมีผู้ตอบอย่างน้อย 20 คนถึงจะเชื่อถือได้) */
export function flagItem(difficulty: number, discrimination: number | null, responses: number): ItemStat["flag"] {
  if (responses < 20) return null;
  if (difficulty < 0.2) return "too_hard";
  if (difficulty > 0.95) return "too_easy";
  if (discrimination !== null && discrimination < 0.2) return "low_discrimination";
  return null;
}

export const ITEM_FLAG_LABELS = {
  too_hard: "ยากเกินไป (ตอบถูก < 20%)",
  too_easy: "ง่ายเกินไป (ตอบถูก > 95%)",
  low_discrimination: "แยกคนเก่ง/อ่อนไม่ได้ (D < 0.2)",
} as const;

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

export function analyzeItems(
  responses: ItemResponse[],
  attemptScores: Map<string, number>,
): ItemStat[] {
  // แบ่งกลุ่มสูง/ต่ำ 27% ตามคะแนนรวม
  const ranked = [...attemptScores.entries()].sort((a, b) => b[1] - a[1]);
  const k = Math.max(1, Math.round(ranked.length * 0.27));
  const upper = new Set(ranked.slice(0, k).map(([id]) => id));
  const lower = new Set(ranked.slice(-k).map(([id]) => id));
  const canDiscriminate = ranked.length >= 10;

  const byQuestion = new Map<string, ItemResponse[]>();
  for (const r of responses) byQuestion.set(r.questionId, [...(byQuestion.get(r.questionId) ?? []), r]);

  return [...byQuestion.entries()].map(([questionId, rs]) => {
    const correct = rs.filter((r) => r.isCorrect).length;
    const difficulty = rs.length ? correct / rs.length : 0;
    const pOf = (set: Set<string>) => {
      const g = rs.filter((r) => set.has(r.attemptId));
      return g.length ? g.filter((r) => r.isCorrect).length / g.length : 0;
    };
    const discrimination = canDiscriminate ? Math.round((pOf(upper) - pOf(lower)) * 100) / 100 : null;
    const choiceCounts: Record<string, number> = {};
    for (const r of rs) if (r.selectedChoiceId) choiceCounts[r.selectedChoiceId] = (choiceCounts[r.selectedChoiceId] ?? 0) + 1;

    const flag = flagItem(difficulty, discrimination, rs.length);

    return {
      questionId,
      responses: rs.length,
      correct,
      difficulty: Math.round(difficulty * 1000) / 1000,
      discrimination,
      blankRate: rs.length ? rs.filter((r) => !r.selectedChoiceId).length / rs.length : 0,
      medianTimeMs: median(rs.map((r) => r.timeSpentMs).filter((t) => t > 0)),
      choiceCounts,
      flag,
    };
  });
}

/** ฮิสโตแกรมคะแนน (%) เป็นช่วงละ binSize */
export function scoreHistogram(percents: number[], binSize = 10): { range: string; count: number }[] {
  const bins = Array.from({ length: Math.ceil(100 / binSize) }, (_, i) => ({
    range: `${i * binSize}–${i === Math.ceil(100 / binSize) - 1 ? 100 : (i + 1) * binSize - 1}`,
    count: 0,
  }));
  for (const p of percents) {
    const i = Math.min(bins.length - 1, Math.floor(p / binSize));
    bins[i]!.count++;
  }
  return bins;
}
