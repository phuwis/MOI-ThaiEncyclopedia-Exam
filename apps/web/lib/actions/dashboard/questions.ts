"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { parseQuestionRows, type ImportedQuestion, type ImportRowError } from "@exam/core";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { readFirstSheet } from "@/lib/excel";
import { requireAdmin } from "@/lib/session";

const questionSchema = z.object({
  id: z.string().optional(),
  roundId: z.string().min(1),
  code: z.string().trim().min(1, "กรุณาใส่รหัสข้อ").max(50),
  text: z.string().trim().min(1, "กรุณาใส่คำถาม"),
  category: z.string().trim().optional(),
  explanation: z.string().trim().optional(),
  imageUrl: z.string().trim().optional(),
  active: z.boolean(),
  choices: z.array(z.string().trim()).transform((c) => c.filter(Boolean)).pipe(z.array(z.string()).min(2, "ต้องมีตัวเลือกอย่างน้อย 2 ข้อ").max(5)),
  correct: z.coerce.number().int().min(0),
});

export type QuestionFormState = { error?: string } | undefined;

/** บันทึกข้อสอบ — แก้ข้อเดิมจะเพิ่ม version (snapshot ในการสอบเก่ายังเหมือนเดิม) */
export async function saveQuestionAction(_prev: QuestionFormState, fd: FormData): Promise<QuestionFormState> {
  const admin = await requireAdmin("manageExams");
  const rawChoices = [0, 1, 2, 3, 4].map((i) => String(fd.get(`choice${i}`) ?? ""));
  const correctRaw = Number(fd.get("correct") ?? -1);
  // ปรับ index เฉลยหลังตัดช่องว่างออก
  const correct = rawChoices.slice(0, correctRaw).filter((c) => c.trim()).length;
  if (!rawChoices[correctRaw]?.trim()) return { error: "กรุณาเลือกคำตอบที่ถูกจากตัวเลือกที่กรอกไว้" };

  const parsed = questionSchema.safeParse({
    id: fd.get("id") || undefined,
    roundId: fd.get("roundId"),
    code: fd.get("code"),
    text: fd.get("text"),
    category: fd.get("category") ?? undefined,
    explanation: fd.get("explanation") ?? undefined,
    imageUrl: fd.get("imageUrl") ?? undefined,
    active: fd.get("active") === "on",
    choices: rawChoices,
    correct,
  });
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(", ") };
  const q = parsed.data;

  const data = {
    code: q.code,
    text: q.text,
    category: q.category || null,
    explanation: q.explanation || null,
    imageUrl: q.imageUrl || null,
    active: q.active,
  };
  const choices = q.choices.map((text, order) => ({ text, order, isCorrect: order === q.correct }));

  let id = q.id;
  try {
    if (id) {
      await prisma.$transaction([
        prisma.choice.deleteMany({ where: { questionId: id } }),
        prisma.question.update({ where: { id }, data: { ...data, version: { increment: 1 }, choices: { create: choices } } }),
      ]);
      await audit(admin.id, "update", "Question", id, { code: q.code });
    } else {
      const created = await prisma.question.create({ data: { ...data, roundId: q.roundId, choices: { create: choices } } });
      id = created.id;
      await audit(admin.id, "create", "Question", id, { code: q.code });
    }
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: `รหัสข้อ ${q.code} ซ้ำในรอบนี้` };
    throw e;
  }
  revalidatePath("/dashboard/questions");
  redirect(`/dashboard/questions?round=${q.roundId}&saved=${encodeURIComponent(q.code)}`);
}

export async function toggleQuestionAction(fd: FormData) {
  const admin = await requireAdmin("manageExams");
  const id = String(fd.get("id"));
  const q = await prisma.question.update({ where: { id }, data: { active: fd.get("active") === "true" } });
  await audit(admin.id, q.active ? "activate" : "deactivate", "Question", id);
  revalidatePath("/dashboard/questions");
}

export async function deleteQuestionAction(fd: FormData) {
  const admin = await requireAdmin("manageExams");
  const id = String(fd.get("id"));
  const used = await prisma.attemptItem.count({ where: { questionId: id } });
  if (used > 0) {
    // มีคนสอบข้อนี้ไปแล้ว: ปิดใช้งานแทนการลบ เพื่อเก็บสถิติไว้
    await prisma.question.update({ where: { id }, data: { active: false } });
    await audit(admin.id, "deactivate", "Question", id, { reason: "used-in-attempts" });
  } else {
    const q = await prisma.question.delete({ where: { id } });
    await audit(admin.id, "delete", "Question", id, { code: q.code });
  }
  revalidatePath("/dashboard/questions");
}

export type ImportResult =
  | { stage: "preview"; filename: string; total: number; questions: (ImportedQuestion & { exists: boolean })[]; errors: ImportRowError[] }
  | { stage: "done"; created: number; updated: number }
  | { stage: "error"; message: string };

/** นำเข้า Excel 2 ขั้น: preview (ตรวจทุกแถว ไม่บันทึก) → commit */
export async function importQuestionsAction(_prev: ImportResult | undefined, fd: FormData): Promise<ImportResult> {
  const admin = await requireAdmin("manageExams");
  const roundId = String(fd.get("roundId") ?? "");
  const mode = String(fd.get("mode") ?? "preview");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { stage: "error", message: "กรุณาเลือกไฟล์ .xlsx" };
  if (file.size > 10 * 1024 * 1024) return { stage: "error", message: "ไฟล์ใหญ่เกิน 10MB" };
  const round = await prisma.examRound.findUnique({ where: { id: roundId } });
  if (!round) return { stage: "error", message: "ไม่พบรอบสอบ" };

  let rows: unknown[][];
  try {
    rows = await readFirstSheet(await file.arrayBuffer());
  } catch {
    return { stage: "error", message: "อ่านไฟล์ไม่ได้ กรุณาใช้ไฟล์ .xlsx จาก template" };
  }
  const { questions, errors } = parseQuestionRows(rows);
  const existing = new Map(
    (await prisma.question.findMany({ where: { roundId, code: { in: questions.map((q) => q.code) } }, select: { id: true, code: true } })).map(
      (q) => [q.code, q.id],
    ),
  );

  if (mode === "preview") {
    await prisma.importJob.create({
      data: { roundId, adminId: admin.id, filename: file.name, status: "PREVIEWED", total: questions.length + errors.length, errors: errors.length ? errors : undefined },
    });
    return {
      stage: "preview",
      filename: file.name,
      total: questions.length + errors.length,
      questions: questions.map((q) => ({ ...q, exists: existing.has(q.code) })),
      errors,
    };
  }

  if (errors.length) return { stage: "error", message: `ยังมี ${errors.length} แถวที่ผิด กรุณาแก้ไฟล์แล้วตรวจสอบใหม่` };

  let created = 0;
  let updated = 0;
  await prisma.$transaction(
    async (tx) => {
      for (const q of questions) {
        const data = { text: q.text, category: q.category, explanation: q.explanation, imageUrl: q.imageUrl, active: q.active };
        const choices = q.choices.map((text, order) => ({ text, order, isCorrect: order === q.correctIndex }));
        const id = existing.get(q.code);
        if (id) {
          await tx.choice.deleteMany({ where: { questionId: id } });
          await tx.question.update({ where: { id }, data: { ...data, version: { increment: 1 }, choices: { create: choices } } });
          updated++;
        } else {
          await tx.question.create({ data: { ...data, code: q.code, roundId, choices: { create: choices } } });
          created++;
        }
      }
    },
    { timeout: 120_000 },
  );
  await prisma.importJob.create({
    data: { roundId, adminId: admin.id, filename: file.name, status: "COMPLETED", total: questions.length, created, updated },
  });
  await audit(admin.id, "import", "Question", roundId, { filename: file.name, created, updated });
  revalidatePath("/dashboard/questions");
  return { stage: "done", created, updated };
}
