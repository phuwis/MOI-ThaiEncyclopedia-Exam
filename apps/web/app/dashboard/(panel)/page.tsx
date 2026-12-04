import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatNumber, formatThaiDate, maskCitizenId } from "@exam/core";
import { prisma } from "@exam/db";
import { Alert, Badge, Card, CardContent, CardHeader, CardTitle, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader, StatCard } from "@/components/dashboard/page-header";
import { getCurrentRound } from "@/lib/rounds";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function DashboardHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const { denied } = await searchParams;
  await requireAdmin();
  const round = await getCurrentRound();
  const startOfDay = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" }) + "T00:00:00+07:00");

  const [examinees, newToday, attempts, passed, certs, today, questions, recent] = await Promise.all([
    prisma.examinee.count(),
    prisma.examinee.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.attempt.count({ where: { roundId: round?.id, status: { not: "IN_PROGRESS" } } }),
    prisma.attempt.count({ where: { roundId: round?.id, passed: true } }),
    prisma.certificate.count({ where: { roundId: round?.id } }),
    prisma.attempt.count({ where: { roundId: round?.id, startedAt: { gte: startOfDay } } }),
    prisma.question.count({ where: { roundId: round?.id, active: true } }),
    prisma.attempt.findMany({
      where: { roundId: round?.id, status: { not: "IN_PROGRESS" } },
      orderBy: { submittedAt: "desc" },
      take: 8,
      include: { examinee: { select: { pidLast4: true, province: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader title="ภาพรวม" description={round ? `รอบปัจจุบัน: ${round.title}` : "ยังไม่มีรอบสอบที่เผยแพร่"} />
      {denied && <Alert variant="warning" className="mb-6">คุณไม่มีสิทธิ์เข้าถึงหน้านั้น</Alert>}
      {round && questions < round.questionCount && (
        <Alert variant="warning" className="mb-6">
          คลังข้อสอบมี {questions} ข้อ น้อยกว่าจำนวนที่ออกต่อครั้ง ({round.questionCount} ข้อ) — ควรมีอย่างน้อย 3–5 เท่าเพื่อลดการแชร์เฉลย
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="ผู้สอบลงทะเบียนทั้งหมด" value={formatNumber(examinees)} hint={`ใหม่วันนี้ ${formatNumber(newToday)} คน`} />
        <StatCard label="ส่งคำตอบแล้ว (รอบนี้)" value={formatNumber(attempts)} hint={`เริ่มสอบวันนี้ ${formatNumber(today)} ครั้ง`} />
        <StatCard label="อัตราผ่าน" value={attempts ? `${((passed / attempts) * 100).toFixed(1)}%` : "–"} hint={`ผ่าน ${formatNumber(passed)} ครั้ง`} />
        <StatCard label="เกียรติบัตรที่ออก" value={formatNumber(certs)} />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>การส่งคำตอบล่าสุด</CardTitle>
          <Link href="/dashboard/analytics" className="flex items-center gap-1 text-sm text-primary">
            สถิติเชิงลึก <ArrowRight className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          <Table>
            <THead><TR><TH>เวลา</TH><TH>ผู้สอบ</TH><TH>จังหวัด</TH><TH className="text-right">คะแนน</TH><TH>ผล</TH></TR></THead>
            <TBody>
              {recent.map((a) => (
                <TR key={a.id}>
                  <TD>{formatThaiDate(a.submittedAt ?? a.startedAt, { withTime: true, short: true })}</TD>
                  <TD className="font-mono text-xs">{maskCitizenId(a.examinee.pidLast4)}</TD>
                  <TD>{a.examinee.province ?? "–"}</TD>
                  <TD className="text-right tabular-nums">{a.score}/{a.total}</TD>
                  <TD>{a.passed ? <Badge variant="success">ผ่าน</Badge> : <Badge variant="destructive">ไม่ผ่าน</Badge>}</TD>
                </TR>
              ))}
              {recent.length === 0 && <TR><TD colSpan={5} className="py-8 text-center text-muted-foreground">ยังไม่มีข้อมูล</TD></TR>}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </>
  );
}
