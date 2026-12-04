import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ShieldX } from "lucide-react";
import { formatThaiDate, maskName } from "@exam/core";
import { prisma } from "@exam/db";
import { track } from "@/lib/events";

export const metadata: Metadata = { title: "ผลการตรวจสอบเกียรติบัตร", robots: { index: false } };
export const dynamic = "force-dynamic";

/** หน้าสาธารณะ: แสดงเฉพาะข้อมูลที่ปิดบังแล้ว */
export default async function VerifyResultPage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).trim().toUpperCase();
  const cert = await prisma.certificate.findFirst({
    where: { OR: [{ verifyCode: code }, { number: code }] },
    include: { round: { select: { title: true } }, examinee: { select: { firstName: true, lastName: true } } },
  });
  await track("CERT_VERIFY", { roundId: cert?.roundId, meta: { found: !!cert } });

  const valid = cert && !cert.revokedAt;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className={`rounded-2xl border p-8 text-center ${valid ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40" : "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40"}`}>
        {valid ? <BadgeCheck className="mx-auto size-14 text-emerald-600" /> : <ShieldX className="mx-auto size-14 text-red-500" />}
        <h1 className="mt-3 text-2xl font-bold">{valid ? "เกียรติบัตรนี้ถูกต้อง" : cert ? "เกียรติบัตรนี้ถูกเพิกถอนแล้ว" : "ไม่พบเกียรติบัตร"}</h1>
        {cert && (
          <dl className="mx-auto mt-6 grid max-w-xs grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-left text-sm">
            <dt className="text-muted-foreground">ผู้ได้รับ</dt>
            <dd className="font-medium">{maskName(cert.examinee.firstName, cert.examinee.lastName)}</dd>
            <dt className="text-muted-foreground">รายการ</dt>
            <dd>{cert.round.title}</dd>
            <dt className="text-muted-foreground">เลขที่</dt>
            <dd>{cert.number}</dd>
            <dt className="text-muted-foreground">วันที่ออก</dt>
            <dd>{formatThaiDate(cert.issuedAt)}</dd>
          </dl>
        )}
      </div>
      <p className="mt-6 text-center text-sm">
        <Link href="/verify" className="text-primary underline">ตรวจสอบเลขอื่น</Link>
      </p>
    </div>
  );
}
