import { notFound } from "next/navigation";
import { ageGroup, formatThaiDate, maskCitizenId, maskName } from "@exam/core";
import { prisma } from "@exam/db";
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Table, TBody, TD, TH, THead, TR } from "@exam/ui";
import { PageHeader } from "@/components/dashboard/page-header";
import {
  cancelAttemptAction, eraseExamineeAction, revokeCertificateAction, setExamineeStatusAction,
} from "@/lib/actions/dashboard/examinees";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ExamineeDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erase?: string }> }) {
  const admin = await requireAdmin("manageExaminees");
  const { erase } = await searchParams;
  const e = await prisma.examinee.findUnique({
    where: { id: (await params).id },
    include: {
      attempts: { orderBy: { startedAt: "desc" }, include: { round: { select: { title: true } } } },
      certificates: { include: { round: { select: { title: true } } }, orderBy: { issuedAt: "desc" } },
    },
  });
  if (!e) notFound();

  return (
    <>
      <PageHeader title={maskName(e.firstName, e.lastName)} description={`เลขบัตร ${maskCitizenId(e.pidLast4)}`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>ประวัติการสอบ</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <THead><TR><TH>รอบ</TH><TH>เริ่ม</TH><TH>สถานะ</TH><TH className="text-right">คะแนน</TH><TH>ผล</TH><TH /></TR></THead>
                <TBody>
                  {e.attempts.map((a) => (
                    <TR key={a.id}>
                      <TD className="text-xs">{a.round.title}</TD>
                      <TD className="text-xs">{formatThaiDate(a.startedAt, { withTime: true, short: true })}</TD>
                      <TD>{a.status === "IN_PROGRESS" ? <Badge variant="warning">กำลังสอบ</Badge> : a.status === "EXPIRED" ? <Badge variant="secondary">หมดเวลา</Badge> : <Badge variant="outline">ส่งแล้ว</Badge>}</TD>
                      <TD className="text-right tabular-nums">{a.score ?? "–"}/{a.total}</TD>
                      <TD>{a.passed === null ? "–" : a.passed ? <Badge variant="success">ผ่าน</Badge> : <Badge variant="destructive">ไม่ผ่าน</Badge>}</TD>
                      <TD>
                        {a.status === "IN_PROGRESS" && (
                          <form action={cancelAttemptAction}>
                            <input type="hidden" name="attemptId" value={a.id} />
                            <Button size="sm" variant="ghost">ยกเลิก</Button>
                          </form>
                        )}
                      </TD>
                    </TR>
                  ))}
                  {e.attempts.length === 0 && <TR><TD colSpan={6} className="py-6 text-center text-muted-foreground">ยังไม่เคยสอบ</TD></TR>}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>เกียรติบัตร</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {e.certificates.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                  <div>
                    <p className="font-medium">{c.number} {c.revokedAt && <Badge variant="destructive">เพิกถอน</Badge>}</p>
                    <p className="text-xs text-muted-foreground">{c.round.title} · ออก {formatThaiDate(c.issuedAt)} · พิมพ์ {c.printCount} ครั้ง</p>
                    {c.revokeReason && <p className="text-xs text-red-600">เหตุผล: {c.revokeReason}</p>}
                  </div>
                  <form action={revokeCertificateAction} className="flex gap-2">
                    <input type="hidden" name="certificateId" value={c.id} />
                    {c.revokedAt ? (
                      <><input type="hidden" name="restore" value="1" /><Button size="sm" variant="outline">คืนสถานะ</Button></>
                    ) : (
                      <><Input name="reason" placeholder="เหตุผล" className="h-8 w-40" required /><Button size="sm" variant="destructive">เพิกถอน</Button></>
                    )}
                  </form>
                </div>
              ))}
              {e.certificates.length === 0 && <p className="text-sm text-muted-foreground">ยังไม่มีเกียรติบัตร</p>}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>ข้อมูล</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">จังหวัด</dt><dd>{e.province ?? "–"}</dd>
                <dt className="text-muted-foreground">ช่วงอายุ</dt><dd>{ageGroup(e.birthYear)}</dd>
                <dt className="text-muted-foreground">ลงทะเบียน</dt><dd>{formatThaiDate(e.createdAt, { short: true })}</dd>
                <dt className="text-muted-foreground">เข้าล่าสุด</dt><dd>{e.lastLoginAt ? formatThaiDate(e.lastLoginAt, { withTime: true, short: true }) : "–"}</dd>
                <dt className="text-muted-foreground">ยินยอม PDPA</dt><dd>{e.consentAt ? formatThaiDate(e.consentAt, { short: true }) : "ยังไม่ยินยอม"}</dd>
              </dl>
              <form action={setExamineeStatusAction} className="mt-4">
                <input type="hidden" name="id" value={e.id} />
                <input type="hidden" name="status" value={e.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE"} />
                <Button variant={e.status === "ACTIVE" ? "outline" : "default"} className="w-full">
                  {e.status === "ACTIVE" ? "ระงับการใช้งาน" : "ยกเลิกการระงับ"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {admin.role === "SUPER_ADMIN" && (
            <Card className="border-red-200">
              <CardHeader><CardTitle className="text-red-700">ลบข้อมูล (คำขอตาม PDPA)</CardTitle></CardHeader>
              <CardContent>
                {erase && <Alert variant="destructive" className="mb-3">พิมพ์คำว่า &quot;ลบ&quot; เพื่อยืนยัน</Alert>}
                <p className="mb-3 text-xs text-muted-foreground">ลบผู้สอบ ผลสอบ และเกียรติบัตรทั้งหมดอย่างถาวร ย้อนกลับไม่ได้</p>
                <form action={eraseExamineeAction} className="flex gap-2">
                  <input type="hidden" name="id" value={e.id} />
                  <Input name="confirm" placeholder='พิมพ์ "ลบ"' className="h-9" />
                  <Button variant="destructive" size="sm">ลบถาวร</Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
