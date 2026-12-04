import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Alert, Button } from "@exam/ui";
import { acceptConsent } from "@/lib/actions/consent";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "ความยินยอม" };

export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl, error } = await searchParams;
  const examinee = await requireExaminee({ allowNoConsent: true });
  if (examinee.consentAt) redirect(callbackUrl ?? "/exam");

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border bg-card p-8 shadow-sm">
        <ShieldCheck className="size-10 text-primary" />
        <h1 className="mt-3 text-2xl font-bold">ประกาศความเป็นส่วนตัว</h1>
        <p className="mt-1 text-muted-foreground">
          สวัสดีคุณ{examinee.firstName} ก่อนเริ่มใช้งาน โปรดอ่านวิธีที่ระบบใช้ข้อมูลของคุณ
        </p>
        <ul className="mt-6 list-disc space-y-2 pl-5 text-sm leading-7">
          <li><b>ข้อมูลที่เก็บ:</b> คำนำหน้า ชื่อ-นามสกุล (ใช้พิมพ์เกียรติบัตร) ปีเกิดและจังหวัด (ใช้ทำสถิติภาพรวมเท่านั้น)</li>
          <li><b>เลขประจำตัวประชาชน:</b> ระบบไม่เก็บเลขเต็ม เก็บเพียงค่าที่เข้ารหัสทางเดียวเพื่อจำว่าเป็นคนเดิม และ 4 หลักท้าย</li>
          <li><b>ผลการสอบ:</b> เก็บคะแนนและคำตอบเพื่อออกเกียรติบัตรและปรับปรุงคุณภาพข้อสอบ</li>
          <li><b>การเปิดเผย:</b> หน้าตรวจสอบเกียรติบัตรแสดงเพียงชื่อและอักษรแรกของนามสกุล</li>
          <li><b>สิทธิของคุณ:</b> ขอดู แก้ไข หรือลบข้อมูลได้ โดยติดต่อผู้ดูแลระบบ</li>
        </ul>
        <Link href="/privacy" className="mt-3 inline-block text-sm text-primary underline">อ่านประกาศฉบับเต็ม</Link>

        {error && <Alert variant="destructive" className="mt-5">กรุณาทำเครื่องหมายยอมรับก่อนดำเนินการต่อ</Alert>}

        <form action={acceptConsent} className="mt-6 space-y-4">
          <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/exam"} />
          <label className="flex items-start gap-3 rounded-xl border p-4">
            <input type="checkbox" name="agree" className="mt-1 size-4 accent-primary" required />
            <span className="text-sm">ข้าพเจ้าได้อ่านและยอมรับประกาศความเป็นส่วนตัว และยินยอมให้ใช้ข้อมูลตามวัตถุประสงค์ข้างต้น</span>
          </label>
          <Button size="lg" className="w-full">ยอมรับและดำเนินการต่อ</Button>
        </form>
      </div>
    </div>
  );
}
