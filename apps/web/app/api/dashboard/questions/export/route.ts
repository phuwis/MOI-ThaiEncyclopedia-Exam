import { NextRequest } from "next/server";
import { prisma } from "@exam/db";
import { auth } from "@/auth";
import { buildQuestionWorkbook } from "@/lib/excel";
import { can } from "@/lib/session";

const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

/** ส่งออกข้อสอบเป็นรูปแบบเดียวกับ template — แก้ใน Excel แล้วนำเข้ากลับได้ */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.kind !== "admin" || !can(session.user.role, "manageExams")) return new Response("Forbidden", { status: 403 });
  const roundId = req.nextUrl.searchParams.get("round") ?? "";
  const round = await prisma.examRound.findUnique({ where: { id: roundId } });
  if (!round) return new Response("Not found", { status: 404 });
  const questions = await prisma.question.findMany({
    where: { roundId },
    orderBy: { code: "asc" },
    include: { choices: { orderBy: { order: "asc" } } },
  });
  const rows = questions.map((q) => ({
    code: q.code,
    text: q.text,
    choice1: q.choices[0]?.text ?? "",
    choice2: q.choices[1]?.text ?? "",
    choice3: q.choices[2]?.text ?? "",
    choice4: q.choices[3]?.text ?? "",
    choice5: q.choices[4]?.text ?? "",
    answer: LETTERS[q.choices.findIndex((c) => c.isCorrect)] ?? "",
    category: q.category ?? "",
    explanation: q.explanation ?? "",
    imageUrl: q.imageUrl ?? "",
    active: q.active ? "Y" : "N",
  }));
  await prisma.auditLog.create({ data: { adminId: session.user.id, action: "export", entity: "Question", entityId: roundId } });
  const buf = await buildQuestionWorkbook(rows);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="questions-${round.year}.xlsx"`,
    },
  });
}
