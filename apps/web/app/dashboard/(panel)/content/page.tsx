import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { formatNumber, formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Badge, Button, Card, Select, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import { createPageAction } from "@/lib/actions/dashboard/content";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "เนื้อหา" };
export const dynamic = "force-dynamic";

export default async function ContentListPage() {
  await requireAdmin("manageContent");
  const [pages, rounds, views] = await Promise.all([
    prisma.contentPage.findMany({ orderBy: [{ roundId: "asc" }, { sortOrder: "asc" }], include: { round: { select: { title: true } } } }),
    prisma.examRound.findMany({ orderBy: { year: "desc" }, select: { id: true, title: true } }),
    prisma.event.groupBy({ by: ["path"], where: { type: "CONTENT_VIEW" }, _count: true }),
  ]);
  const viewsBySlug = new Map(views.map((v) => [v.path?.replace("/learn/", ""), v._count]));

  return (
    <>
      <PageHeader
        title="เนื้อหา"
        description="หน้าศึกษาเนื้อหาแบบต่อบล็อก: ข้อความ วิดีโอ YouTube รูปภาพ การ์ด ฯลฯ"
        actions={
          <form action={createPageAction} className="flex gap-2">
            <Select name="roundId" defaultValue={rounds[0]?.id} className="w-auto">
              {rounds.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              <option value="">ทุกรอบ (ไม่ผูกปี)</option>
            </Select>
            <Button><Plus /> สร้างหน้าใหม่</Button>
          </form>
        }
      />
      <Card>
        <Table>
          <THead><TR><TH>#</TH><TH>ชื่อหน้า</TH><TH>รอบ</TH><TH>สถานะ</TH><TH>เผยแพร่ล่าสุด</TH><TH className="text-right">เข้าชม</TH></TR></THead>
          <TBody>
            {pages.map((p) => (
              <TR key={p.id}>
                <TD className="text-muted-foreground">{p.sortOrder + 1}</TD>
                <TD><Link href={`/dashboard/content/${p.id}`} className="font-medium text-primary hover:underline">{p.title}</Link><p className="text-xs text-muted-foreground">/learn/{p.slug}</p></TD>
                <TD className="text-xs">{p.round?.title ?? "ทุกรอบ"}</TD>
                <TD>{p.status === "PUBLISHED" ? <Badge variant="success">เผยแพร่</Badge> : <Badge variant="secondary">ร่าง</Badge>}</TD>
                <TD className="text-xs">{p.publishedAt ? formatThaiDate(p.publishedAt, { withTime: true, short: true }) : "–"}</TD>
                <TD className="text-right tabular-nums">{formatNumber(viewsBySlug.get(p.slug) ?? 0)}</TD>
              </TR>
            ))}
            {pages.length === 0 && <TR><TD colSpan={6} className="py-10 text-center text-muted-foreground">ยังไม่มีหน้าเนื้อหา</TD></TR>}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
