import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatNumber, formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Badge, buttonVariants, Card, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "รอบสอบ" };
export const dynamic = "force-dynamic";

const STATUS = { DRAFT: ["ฉบับร่าง", "secondary"], PUBLISHED: ["เผยแพร่", "success"], ARCHIVED: ["เก็บถาวร", "outline"] } as const;

export default async function RoundsPage() {
  await requireAdmin("manageExams");
  const rounds = await prisma.examRound.findMany({
    orderBy: { year: "desc" },
    include: { _count: { select: { questions: true, attempts: true, certificates: true } } },
  });

  return (
    <>
      <PageHeader
        title="รอบสอบ & เกียรติบัตร"
        description="1 รอบ = สารานุกรมไทย 1 ปี ผูกกับข้อสอบ เนื้อหา และแบบเกียรติบัตร"
        actions={<Link href="/dashboard/rounds/new" className={buttonVariants()}><Plus /> สร้างรอบใหม่</Link>}
      />
      <Card>
        <Table>
          <THead><TR><TH>ปี</TH><TH>ชื่อรอบ</TH><TH>สถานะ</TH><TH>ช่วงเวลา</TH><TH className="text-right">ข้อสอบ</TH><TH className="text-right">ผู้สอบ</TH><TH className="text-right">เกียรติบัตร</TH></TR></THead>
          <TBody>
            {rounds.map((r) => (
              <TR key={r.id}>
                <TD className="font-medium">{r.year}</TD>
                <TD><Link href={`/dashboard/rounds/${r.id}`} className="text-primary hover:underline">{r.title}</Link></TD>
                <TD><Badge variant={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge></TD>
                <TD className="text-xs">{formatThaiDate(r.opensAt, { short: true })} – {formatThaiDate(r.closesAt, { short: true })}</TD>
                <TD className="text-right tabular-nums">{formatNumber(r._count.questions)}</TD>
                <TD className="text-right tabular-nums">{formatNumber(r._count.attempts)}</TD>
                <TD className="text-right tabular-nums">{formatNumber(r._count.certificates)}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
