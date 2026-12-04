import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { formatNumber, formatThaiDate, isValidCitizenId, maskCitizenId, maskName } from "@exam/core";
import { hashCitizenId } from "@exam/core/server";
import { prisma, type Prisma } from "@exam/db";
import { Alert, Badge, Button, buttonVariants, Card, Input, Select, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import { env } from "@/lib/env";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "ผู้สอบ" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

/**
 * รายชื่อผู้สอบแบบปิดบังข้อมูล
 * ค้นหาด้วยเลขบัตรเต็ม 13 หลักได้ (ระบบแปลงเป็น hash แล้วค้น ไม่ได้เก็บเลขจริง)
 */
export default async function ExamineesPage({
  searchParams,
}: {
  searchParams: Promise<{ pid?: string; province?: string; status?: string; page?: string; erased?: string }>;
}) {
  await requireAdmin("manageExaminees");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const pidInput = sp.pid?.replace(/\D/g, "") ?? "";
  const pidInvalid = pidInput.length > 0 && !isValidCitizenId(pidInput);

  const where: Prisma.ExamineeWhereInput = {
    ...(pidInput && !pidInvalid ? { pidHash: hashCitizenId(pidInput, env.pidPepper) } : {}),
    ...(sp.province ? { province: sp.province } : {}),
    ...(sp.status === "SUSPENDED" ? { status: "SUSPENDED" } : {}),
  };
  const [rows, total, provinces] = await Promise.all([
    prisma.examinee.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { attempts: true, certificates: true } } },
    }),
    prisma.examinee.count({ where }),
    prisma.examinee.groupBy({ by: ["province"], _count: true, orderBy: { province: "asc" } }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <>
      <PageHeader title="ผู้สอบ" description={`ทั้งหมด ${formatNumber(total)} คน · แสดงข้อมูลแบบปิดบังตาม PDPA`} />
      {sp.erased && <Alert variant="success" className="mb-4">ลบข้อมูลผู้สอบแล้ว</Alert>}
      <form className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-64 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="pid" defaultValue={sp.pid} placeholder="ค้นด้วยเลขบัตรประชาชน 13 หลัก" className="pl-9" inputMode="numeric" />
        </div>
        <Select name="province" defaultValue={sp.province ?? ""} className="w-auto">
          <option value="">ทุกจังหวัด</option>
          {provinces.map((p) => p.province && <option key={p.province} value={p.province}>{p.province} ({p._count})</option>)}
        </Select>
        <Select name="status" defaultValue={sp.status ?? ""} className="w-auto">
          <option value="">ทุกสถานะ</option>
          <option value="SUSPENDED">ถูกระงับ</option>
        </Select>
        <Button variant="secondary">ค้นหา</Button>
      </form>
      {pidInvalid && <Alert variant="warning" className="mb-4">เลขบัตรประชาชนไม่ถูกต้อง (ตรวจ check digit ไม่ผ่าน)</Alert>}

      <Card>
        <Table>
          <THead><TR><TH>เลขบัตร</TH><TH>ชื่อ</TH><TH>จังหวัด</TH><TH>ลงทะเบียน</TH><TH className="text-right">สอบ</TH><TH className="text-right">เกียรติบัตร</TH><TH>สถานะ</TH></TR></THead>
          <TBody>
            {rows.map((e) => (
              <TR key={e.id}>
                <TD><Link href={`/dashboard/examinees/${e.id}`} className="font-mono text-xs text-primary hover:underline">{maskCitizenId(e.pidLast4)}</Link></TD>
                <TD>{maskName(e.firstName, e.lastName)}</TD>
                <TD>{e.province ?? "–"}</TD>
                <TD className="text-xs">{formatThaiDate(e.createdAt, { short: true })}</TD>
                <TD className="text-right tabular-nums">{e._count.attempts}</TD>
                <TD className="text-right tabular-nums">{e._count.certificates}</TD>
                <TD>{e.status === "SUSPENDED" ? <Badge variant="destructive">ระงับ</Badge> : <Badge variant="secondary">ปกติ</Badge>}</TD>
              </TR>
            ))}
            {rows.length === 0 && <TR><TD colSpan={7} className="py-10 text-center text-muted-foreground">ไม่พบผู้สอบ</TD></TR>}
          </TBody>
        </Table>
      </Card>
      {pages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          {page > 1 && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`?${new URLSearchParams({ ...sp, page: String(page - 1) } as Record<string, string>)}`}>ก่อนหน้า</Link>}
          {page < pages && <Link className={buttonVariants({ variant: "outline", size: "sm" })} href={`?${new URLSearchParams({ ...sp, page: String(page + 1) } as Record<string, string>)}`}>ถัดไป</Link>}
        </div>
      )}
    </>
  );
}
