import type { Metadata } from "next";
import Link from "next/link";
import { formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Badge, Button, buttonVariants, Card, Select, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "บันทึกการใช้งาน" };
export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ entity?: string; admin?: string; page?: string }> }) {
  await requireAdmin("viewAudit");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const where = { ...(sp.entity ? { entity: sp.entity } : {}), ...(sp.admin ? { adminId: sp.admin } : {}) };
  const [logs, entities, admins] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 100, take: 101, include: { admin: { select: { name: true } } } }),
    prisma.auditLog.groupBy({ by: ["entity"], _count: true }),
    prisma.adminUser.findMany({ select: { id: true, name: true } }),
  ]);
  const hasNext = logs.length > 100;

  return (
    <>
      <PageHeader title="บันทึกการใช้งาน" description="ทุกการกระทำของผู้ดูแลระบบ (ตรวจสอบย้อนหลังได้)" />
      <form className="mb-4 flex gap-2">
        <Select name="entity" defaultValue={sp.entity ?? ""} className="w-auto">
          <option value="">ทุกประเภท</option>
          {entities.map((e) => <option key={e.entity} value={e.entity}>{e.entity} ({e._count})</option>)}
        </Select>
        <Select name="admin" defaultValue={sp.admin ?? ""} className="w-auto">
          <option value="">ผู้ดูแลทุกคน</option>
          {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <Button variant="secondary">กรอง</Button>
      </form>
      <Card>
        <Table>
          <THead><TR><TH>เวลา</TH><TH>ผู้ดูแล</TH><TH>การกระทำ</TH><TH>ประเภท</TH><TH>รายละเอียด</TH><TH>IP</TH></TR></THead>
          <TBody>
            {logs.slice(0, 100).map((l) => (
              <TR key={l.id}>
                <TD className="whitespace-nowrap text-xs">{formatThaiDate(l.createdAt, { withTime: true, short: true })}</TD>
                <TD>{l.admin?.name ?? "–"}</TD>
                <TD><Badge variant="outline">{l.action}</Badge></TD>
                <TD className="text-xs">{l.entity}</TD>
                <TD className="max-w-sm truncate font-mono text-[11px] text-muted-foreground">{l.meta ? JSON.stringify(l.meta) : l.entityId}</TD>
                <TD className="text-xs">{l.ip ?? "–"}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
      <div className="mt-4 flex justify-end gap-2">
        {page > 1 && <Link href={`?${new URLSearchParams({ ...sp, page: String(page - 1) } as Record<string, string>)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>ใหม่กว่า</Link>}
        {hasNext && <Link href={`?${new URLSearchParams({ ...sp, page: String(page + 1) } as Record<string, string>)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>เก่ากว่า</Link>}
      </div>
    </>
  );
}
