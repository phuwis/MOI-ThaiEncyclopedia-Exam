import { z } from "zod";

/** snapshot ของคำถามตอนเริ่มสอบ เก็บใน AttemptItem.snapshot */
export const questionSnapshotSchema = z.object({
  questionId: z.string(),
  code: z.string(),
  version: z.number().int(),
  text: z.string(),
  imageUrl: z.string().nullable(),
  explanation: z.string().nullable(),
  category: z.string().nullable(),
  choices: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      isCorrect: z.boolean(),
    }),
  ),
});
export type QuestionSnapshot = z.infer<typeof questionSnapshotSchema>;

/** ส่วนที่ส่งให้ผู้สอบเห็น (ตัดเฉลยออก) */
export type PublicQuestion = {
  order: number;
  text: string;
  imageUrl: string | null;
  choices: { id: string; text: string }[];
  selectedChoiceId: string | null;
};

export function toPublicQuestion(
  order: number,
  snapshot: QuestionSnapshot,
  choiceOrder: string[],
  selectedChoiceId: string | null,
): PublicQuestion {
  const byId = new Map(snapshot.choices.map((c) => [c.id, c]));
  return {
    order,
    text: snapshot.text,
    imageUrl: snapshot.imageUrl,
    choices: choiceOrder
      .map((id) => byId.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .map((c) => ({ id: c.id, text: c.text })),
    selectedChoiceId,
  };
}

export function isChoiceCorrect(snapshot: QuestionSnapshot, choiceId: string | null): boolean {
  if (!choiceId) return false;
  return snapshot.choices.some((c) => c.id === choiceId && c.isCorrect);
}

export type GradeResult = {
  score: number;
  total: number;
  /** 0–100 ปัดทศนิยม 2 ตำแหน่ง */
  percent: number;
  passed: boolean;
  items: { order: number; isCorrect: boolean }[];
};

/** ตรวจคะแนนจาก snapshot เท่านั้น (แก้ข้อสอบทีหลังไม่กระทบผลเดิม) */
export function gradeAttempt(
  items: { order: number; snapshot: QuestionSnapshot; selectedChoiceId: string | null }[],
  passPercent: number,
): GradeResult {
  const graded = items.map((it) => ({
    order: it.order,
    isCorrect: isChoiceCorrect(it.snapshot, it.selectedChoiceId),
  }));
  const score = graded.filter((g) => g.isCorrect).length;
  const total = items.length;
  const percent = total === 0 ? 0 : Math.round((score / total) * 10000) / 100;
  return { score, total, percent, passed: total > 0 && percent >= passPercent, items: graded };
}
