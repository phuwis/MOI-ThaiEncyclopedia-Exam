import { NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { ageGroup, maskCitizenId } from "@exam/core";
import { prisma } from "@exam/db";
import { auth } from "@/auth";
import { parseRange } from "@/lib/analytics";
import { can } from "@/lib/session";

/** ส่งออกผลสอบแบบไม่ระบุตัวตน (เลขบัตรปิดบัง ไม่มีชื่อ) สำหรับวิเคราะห์ต่อ */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (session?.user?.kind !== "admin" || !can(session.user.role, "viewAnalytics")) return new Response("Forbidden", { status: 403 });
  const sp = req.nextUrl.searchParams;
  const roundId = sp.get("round") ?? "";
  const { from, to, fromDay, toDay } = parseRange(sp.get("from") ?? undefined, sp.get("to") ?? undefined);
  const round = await prisma.examRound.findUnique({ where: { id: roundId } });
  if (!round) return new Response("Not found", { status: 404 });

  const attempts = await prisma.attempt.findMany({
    where: { roundId, startedAt: { gte: from, lte: to }, status: { not: "IN_PROGRESS" } },
    orderBy: { startedAt: "asc" },
    include: { examinee: { select: { pidLast4: true, province: true, birthYear: true } }, certificate: { select: { number: true } } },
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ผลสอบ", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "รหัสการสอบ", key: "id", width: 28 },
    { header: "ผู้สอบ (ปิดบัง)", key: "pid", width: 20 },
    { header: "จังหวัด", key: "province", width: 16 },
    { header: "ช่วงอายุ", key: "age", width: 12 },
    { header: "เริ่ม", key: "startedAt", width: 20 },
    { header: "ส่ง", key: "submittedAt", width: 20 },
    { header: "นาที", key: "minutes", width: 8 },
    { header: "สถานะ", key: "status", width: 12 },
    { header: "คะแนน", key: "score", width: 8 },
    { header: "เต็ม", key: "total", width: 8 },
    { header: "%", key: "percent", width: 8 },
    { header: "ผล", key: "passed", width: 8 },
    { header: "อุปกรณ์", key: "device", width: 10 },
    { header: "เลขเกียรติบัตร", key: "cert", width: 18 },
  ];
  ws.getRow(1).font = { bold: true };
  for (const a of attempts) {
    ws.addRow({
      id: a.id,
      pid: maskCitizenId(a.examinee.pidLast4),
      province: a.examinee.province ?? "",
      age: ageGroup(a.examinee.birthYear),
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      minutes: a.submittedAt ? Math.round((a.submittedAt.getTime() - a.startedAt.getTime()) / 6000) / 10 : null,
      status: a.status === "EXPIRED" ? "หมดเวลา" : "ส่งแล้ว",
      score: a.score,
      total: a.total,
      percent: a.percent,
      passed: a.passed ? "ผ่าน" : "ไม่ผ่าน",
      device: a.device,
      cert: a.certificate?.number ?? "",
    });
  }
  await prisma.auditLog.create({ data: { adminId: session.user.id, action: "export", entity: "Attempt", entityId: roundId, meta: { from: fromDay, to: toDay, rows: attempts.length } } });
  const buf = await wb.xlsx.writeBuffer();
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="results-${round.year}-${fromDay}-${toDay}.xlsx"`,
    },
  });
}
