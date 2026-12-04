import type { Metadata } from "next";
import { formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Input, Select, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { AdminCreateForm } from "@/components/dashboard/admin-create-form";
import { PageHeader } from "@/components/dashboard/page-header";
import { resetAdminPasswordAction, updateAdminAction } from "@/lib/actions/dashboard/admins";
import { requireAdmin, ROLE_LABELS } from "@/lib/session";

export const metadata: Metadata = { title: "ผู้ดูแลระบบ" };
export const dynamic = "force-dynamic";

export default async function AdminsPage() {
  const me = await requireAdmin("manageAdmins");
  const admins = await prisma.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  const roles = Object.entries(ROLE_LABELS) as [string, string][];

  return (
    <>
      <PageHeader title="ผู้ดูแลระบบ" description="กำหนดสิทธิ์ตามหน้าที่: จัดการข้อสอบ / จัดการเนื้อหา / ดูรายงานอย่างเดียว" />
      <Card className="mb-6">
        <CardHeader><CardTitle>เพิ่มผู้ดูแล</CardTitle></CardHeader>
        <CardContent><AdminCreateForm roles={roles} /></CardContent>
      </Card>
      <Card>
        <Table>
          <THead><TR><TH>ชื่อ</TH><TH>อีเมล</TH><TH>สิทธิ์ / สถานะ</TH><TH>เข้าล่าสุด</TH><TH>รีเซ็ตรหัสผ่าน</TH></TR></THead>
          <TBody>
            {admins.map((a) => (
              <TR key={a.id}>
                <TD className="font-medium">{a.name}{a.id === me.id && " (คุณ)"}</TD>
                <TD className="text-xs">{a.email}</TD>
                <TD>
                  <form action={updateAdminAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <Select name="role" defaultValue={a.role} className="h-8 w-auto text-xs" disabled={a.id === me.id}>
                      {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </Select>
                    <label className="flex items-center gap-1 text-xs"><Checkbox name="active" defaultChecked={a.active} disabled={a.id === me.id} /> ใช้งาน</label>
                    {a.id !== me.id && <Button size="sm" variant="outline">บันทึก</Button>}
                  </form>
                </TD>
                <TD className="text-xs">{a.lastLoginAt ? formatThaiDate(a.lastLoginAt, { withTime: true, short: true }) : "–"}</TD>
                <TD>
                  <form action={resetAdminPasswordAction} className="flex gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    <Input name="password" type="password" placeholder="รหัสใหม่" minLength={10} className="h-8 w-36" required />
                    <Button size="sm" variant="ghost">ตั้ง</Button>
                  </form>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
