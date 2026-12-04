import type { Metadata } from "next";
import Link from "next/link";
import { Award, CheckCircle2, Clock, ListChecks, PlayCircle, RotateCcw, Target, XCircle } from "lucide-react";
import { formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Alert, Badge, Button, buttonVariants, cn } from "@exam/ui";
import { startExamAction } from "@/lib/actions/exam";
import { getRequiredContentProgress } from "@/lib/content-progress";
import { getStartCheck } from "@/lib/exam";
import { getCurrentRound } from "@/lib/rounds";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "ทำแบบทดสอบ" };
export const dynamic = "force-dynamic";

export default async function ExamPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const examinee = await requireExaminee({ callbackUrl: "/exam" });
  const round = await getCurrentRound();

  if (!round) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-muted-foreground">ขณะนี้ยังไม่มีรอบสอบที่เปิดให้บริการ</div>;
  }

  const progress = round.requireContent ? await getRequiredContentProgress(round.id, examinee.id) : null;
  const { check, attempts } = await getStartCheck(examinee, round, progress?.completed ?? true);
  const certificate = await prisma.certificate.findUnique({
    where: { examineeId_roundId: { examineeId: examinee.id, roundId: round.id } },
  });
  const finished = attempts.filter((a) => a.status !== "IN_PROGRESS");

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-sm font-medium text-primary">แบบทดสอบ</p>
      <h1 className="mt-1 text-3xl font-bold">{round.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        เปิดสอบ {formatThaiDate(round.opensAt)} – {formatThaiDate(round.closesAt)}
      </p>

      {error && <Alert variant="destructive" className="mt-6">{error}</Alert>}

      {certificate ? (
        <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/40">
          <div className="flex items-start gap-3">
            <Award className="size-8 shrink-0 text-emerald-700" />
            <div>
              <p className="text-lg font-semibold text-emerald-900 dark:text-emerald-200">คุณผ่านการทดสอบรอบนี้แล้ว</p>
              <p className="text-sm text-emerald-800 dark:text-emerald-300">เกียรติบัตรเลขที่ {certificate.number}</p>
              <Link href={`/certificates/${certificate.number}`} className={cn(buttonVariants(), "mt-4")}>
                พิมพ์เกียรติบัตร
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="font-semibold">กติกาการทดสอบ</h2>
          <ul className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2"><ListChecks className="size-4 text-primary" /> ข้อสอบปรนัย {round.questionCount} ข้อ (สุ่มจากคลังข้อสอบ)</li>
            <li className="flex items-center gap-2"><Target className="size-4 text-primary" /> ต้องได้คะแนนอย่างน้อย {round.passPercent}%</li>
            <li className="flex items-center gap-2"><Clock className="size-4 text-primary" /> {round.timeLimitMinutes ? `เวลา ${round.timeLimitMinutes} นาที ครบเวลาระบบส่งให้อัตโนมัติ` : "ไม่จำกัดเวลา"}</li>
            <li className="flex items-center gap-2"><RotateCcw className="size-4 text-primary" /> {round.maxAttempts ? `สอบได้สูงสุด ${round.maxAttempts} ครั้ง` : "ไม่ผ่านสอบใหม่ได้"}{round.cooldownMinutes ? ` (เว้น ${round.cooldownMinutes} นาที)` : ""}</li>
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">ระบบบันทึกคำตอบทุกครั้งที่เลือก หากอินเทอร์เน็ตหลุดสามารถกลับมาทำต่อได้ภายในเวลาที่กำหนด</p>

          {progress && !progress.completed && (
            <Alert variant="warning" className="mt-5">
              <p className="font-medium">ต้องดูวิดีโอต่อไปนี้ให้จบก่อนเริ่มสอบ</p>
              <ul className="mt-2 list-disc pl-5">
                {progress.required.map((r) => (
                  <li key={r.blockId}>
                    <Link href={`/learn/${r.pageSlug}`} className="underline">{r.pageTitle}</Link>
                    {progress.done.has(r.blockId) && " ✓"}
                  </li>
                ))}
              </ul>
            </Alert>
          )}

          <form action={startExamAction} className="mt-6">
            {check.ok ? (
              <Button size="lg" className="w-full sm:w-auto">
                <PlayCircle /> {check.resumeAttempt ? "ทำแบบทดสอบต่อ" : finished.length ? "เริ่มทำแบบทดสอบอีกครั้ง" : "เริ่มทำแบบทดสอบ"}
              </Button>
            ) : (
              <Alert variant="info">
                {check.message}
                {check.retryAt && ` (ได้ตั้งแต่ ${formatThaiDate(check.retryAt, { withTime: true })})`}
              </Alert>
            )}
          </form>
        </div>
      )}

      {finished.length > 0 && (
        <section className="mt-10">
          <h2 className="font-semibold">ผลการทดสอบรอบนี้</h2>
          <ul className="mt-3 divide-y rounded-xl border">
            {finished.map((a, i) => (
              <li key={a.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span>ครั้งที่ {finished.length - i} · {formatThaiDate(a.submittedAt ?? a.startedAt, { withTime: true, short: true })}</span>
                <span className="flex items-center gap-3">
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
      )}
    </div>
  );
}
