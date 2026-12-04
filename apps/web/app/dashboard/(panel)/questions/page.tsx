import type { Metadata } from "next";
import Link from "next/link";
import { Download, FileSpreadsheet, Plus, Search } from "lucide-react";
import { formatNumber } from "@exam/core";
import { prisma, type Prisma } from "@exam/db";
import { Alert, Badge, Button, buttonVariants, Card, Input, Select, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import { RoundPicker } from "@/components/dashboard/round-picker";
import { deleteQuestionAction, toggleQuestionAction } from "@/lib/actions/dashboard/questions";
import { resolveRound } from "@/lib/dashboard-round";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "คลังข้อสอบ" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ round?: string; q?: string; category?: string; status?: string; page?: string; saved?: string }>;
}) {
  await requireAdmin("manageExams");
  const sp = await searchParams;
  const { rounds, round } = await resolveRound(sp.round);
  if (!round) return <Alert>ยังไม่มีรอบสอบ <Link href="/dashboard/rounds/new" className="underline">สร้างรอบสอบ</Link></Alert>;

  const page = Math.max(1, Number(sp.page ?? 1));
  const where: Prisma.QuestionWhereInput = {
    roundId: round.id,
    ...(sp.q ? { OR: [{ text: { contains: sp.q, mode: "insensitive" } }, { code: { contains: sp.q, mode: "insensitive" } }] } : {}),
    ...(sp.category ? { category: sp.category } : {}),
    ...(sp.status === "active" ? { active: true } : sp.status === "inactive" ? { active: false } : {}),
  };
  const [questions, total, categories, activeCount] = await Promise.all([
    prisma.question.findMany({
      where,
      orderBy: { code: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { choices: { where: { isCorrect: true }, select: { text: true } }, _count: { select: { items: true } } },
    }),
    prisma.question.count({ where }),
    prisma.question.groupBy({ by: ["category"], where: { roundId: round.id }, _count: true, orderBy: { category: "asc" } }),
    prisma.question.count({ where: { roundId: round.id, active: true } }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const qs = (p: number) => `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([k, v]) => v && k !== "saved")), round: round.id, page: String(p) })}`;

  return (
    <>
      <PageHeader
        title="คลังข้อสอบ"
        description={`ใช้งาน ${formatNumber(activeCount)} ข้อ — ระบบสุ่มจากข้อที่ใช้งานอยู่`}
        actions={
          <>
            <RoundPicker rounds={rounds} value={round.id} />
            <a href={`/api/dashboard/questions/export?round=${round.id}`} className={buttonVariants({ variant: "outline" })}><Download /> ส่งออก Excel</a>
            <Link href={`/dashboard/questions/import?round=${round.id}`} className={buttonVariants({ variant: "outline" })}><FileSpreadsheet /> นำเข้า Excel</Link>
            <Link href={`/dashboard/questions/new?round=${round.id}`} className={buttonVariants()}><Plus /> เพิ่มข้อสอบ</Link>
          </>
        }
      />
      {sp.saved && <Alert variant="success" className="mb-4">บันทึกข้อ {sp.saved} แล้ว</Alert>}

      <form className="mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="round" value={round.id} />
        <div className="relative min-w-64 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={sp.q} placeholder="ค้นหาคำถามหรือรหัสข้อ" className="pl-9" />
        </div>
        <Select name="category" defaultValue={sp.category ?? ""} className="w-auto">
          <option value="">ทุกหมวด</option>
          {categories.map((c) => c.category && <option key={c.category} value={c.category}>{c.category} ({c._count})</option>)}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""} className="w-auto">
          <option value="">ทุกสถานะ</option>
          <option value="active">ใช้งาน</option>
          <option value="inactive">ปิดใช้งาน</option>
        </Select>
        <Button variant="secondary">กรอง</Button>
      </form>

      <Card>
        <Table>
          <THead><TR><TH>รหัส</TH><TH>คำถาม</TH><TH>เฉลย</TH><TH>หมวด</TH><TH className="text-right">ถูกสุ่ม</TH><TH>สถานะ</TH><TH /></TR></THead>
          <TBody>
            {questions.map((q) => (
              <TR key={q.id}>
                <TD className="font-mono text-xs">{q.code}</TD>
                <TD className="max-w-md"><Link href={`/dashboard/questions/${q.id}`} className="line-clamp-2 hover:text-primary hover:underline">{q.text}</Link></TD>
                <TD className="max-w-40 truncate text-xs text-muted-foreground">{q.choices[0]?.text}</TD>
                <TD className="text-xs">{q.category ?? "–"}</TD>
                <TD className="text-right tabular-nums">{formatNumber(q._count.items)}</TD>
                <TD>{q.active ? <Badge variant="success">ใช้งาน</Badge> : <Badge variant="secondary">ปิด</Badge>}</TD>
                <TD>
                  <div className="flex justify-end gap-1">
                    <form action={toggleQuestionAction}>
                      <input type="hidden" name="id" value={q.id} />
                      <input type="hidden" name="active" value={String(!q.active)} />
                      <Button size="sm" variant="ghost">{q.active ? "ปิด" : "เปิด"}</Button>
                    </form>
                    <form action={deleteQuestionAction}>
                      <input type="hidden" name="id" value={q.id} />
                      <Button size="sm" variant="ghost" className="text-destructive" title={q._count.items ? "มีคนสอบแล้ว จะปิดใช้งานแทนการลบ" : "ลบ"}>ลบ</Button>
                    </form>
                  </div>
                </TD>
              </TR>
            ))}
            {questions.length === 0 && <TR><TD colSpan={7} className="py-10 text-center text-muted-foreground">ไม่พบข้อสอบ</TD></TR>}
          </TBody>
        </Table>
      </Card>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">ทั้งหมด {formatNumber(total)} ข้อ · หน้า {page}/{pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs(page - 1)}>ก่อนหน้า</Link>}
            {page < pages && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={qs(page + 1)}>ถัดไป</Link>}
          </div>
        </div>
      )}
    </>
  );
}
