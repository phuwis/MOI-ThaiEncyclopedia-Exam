import type { Metadata } from "next";
import Link from "next/link";
import { Award, CheckCircle2, Printer, XCircle } from "lucide-react";
import { formatThaiDate, maskCitizenId } from "@exam/core";
import { prisma } from "@exam/db";
import { Badge, buttonVariants } from "@exam/ui";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "ประวัติการสอบ" };
export const dynamic = "force-dynamic";

/** ดูคะแนนและพิมพ์เกียรติบัตรย้อนหลังทุกปี (ต้อง login ด้วย ThaID) */
export default async function HistoryPage() {
  const examinee = await requireExaminee({ callbackUrl: "/history" });
  const rounds = await prisma.examRound.findMany({
    where: { attempts: { some: { examineeId: examinee.id } } },
    orderBy: { year: "desc" },
    include: {
      attempts: { where: { examineeId: examinee.id, status: { not: "IN_PROGRESS" } }, orderBy: { startedAt: "desc" } },
      certificates: { where: { examineeId: examinee.id } },
    },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold">ประวัติการสอบ</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {examinee.title}{examinee.firstName} {examinee.lastName} · เลขบัตร {maskCitizenId(examinee.pidLast4)}
      </p>

      {rounds.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          ยังไม่มีประวัติการสอบ <Link href="/exam" className="text-primary underline">เริ่มทำแบบทดสอบ</Link>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {rounds.map((r) => {
            const cert = r.certificates[0];
            const best = r.attempts.reduce<number | null>((m, a) => (a.percent !== null && (m === null || a.percent > m) ? a.percent : m), null);
            return (
              <section key={r.id} className="rounded-2xl border bg-card shadow-sm">
                <header className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                  <div>
                    <p className="font-semibold">{r.title}</p>
                    <p className="text-sm text-muted-foreground">
                      สอบ {r.attempts.length} ครั้ง{best !== null ? ` · คะแนนสูงสุด ${best.toFixed(2)}%` : ""}
                    </p>
                  </div>
                  {cert ? (
                    <Link href={`/certificates/${cert.number}`} className={buttonVariants({ size: "sm" })}>
                      <Printer /> พิมพ์เกียรติบัตร
                    </Link>
                  ) : (
                    <Badge variant="secondary">ยังไม่ได้รับเกียรติบัตร</Badge>
                  )}
                </header>
                {cert && (
                  <p className="flex items-center gap-2 border-b bg-emerald-50/60 px-5 py-2 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <Award className="size-4" /> เกียรติบัตรเลขที่ {cert.number} ออกเมื่อ {formatThaiDate(cert.issuedAt)}
                  </p>
                )}
                <ul className="divide-y">
                  {r.attempts.map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                      <span>{formatThaiDate(a.submittedAt ?? a.startedAt, { withTime: true, short: true })}</span>
                      <span className="flex items-center gap-3">
                        <span className="tabular-nums">{a.score}/{a.total}</span>
                        {a.passed ? (
                          <Badge variant="success"><CheckCircle2 className="size-3" /> ผ่าน</Badge>
                        ) : (
                          <Badge variant="destructive"><XCircle className="size-3" /> ไม่ผ่าน</Badge>
                        )}
                        <Link href={`/exam/${a.id}/result`} className="text-primary underline">ดูผล</Link>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
