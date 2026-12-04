import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Award, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { formatThaiDate, questionSnapshotSchema } from "@exam/core";
import { buttonVariants, cn } from "@exam/ui";
import { getOwnAttempt } from "@/lib/exam";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "ผลการทดสอบ" };
export const dynamic = "force-dynamic";

const LETTERS = ["ก", "ข", "ค", "ง", "จ"];

export default async function ResultPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const examinee = await requireExaminee();
  const attempt = await getOwnAttempt(attemptId, examinee.id);
  if (!attempt) notFound();
  if (attempt.status === "IN_PROGRESS") redirect(`/exam/${attempt.id}`);

  const passed = !!attempt.passed;
  const percent = attempt.percent ?? 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className={cn("rounded-3xl p-8 text-center", passed ? "bg-emerald-50 dark:bg-emerald-950/40" : "bg-red-50 dark:bg-red-950/40")}>
        {passed ? <Award className="mx-auto size-14 text-emerald-600" /> : <XCircle className="mx-auto size-14 text-red-500" />}
        <h1 className={cn("mt-3 text-3xl font-bold", passed ? "text-emerald-800 dark:text-emerald-300" : "text-red-700 dark:text-red-300")}>
          {passed ? "ยินดีด้วย คุณผ่านการทดสอบ" : "ยังไม่ผ่านการทดสอบ"}
        </h1>
        {attempt.status === "EXPIRED" && <p className="mt-1 text-sm text-muted-foreground">ระบบส่งคำตอบให้อัตโนมัติเมื่อหมดเวลา</p>}

        <div className="mx-auto mt-6 flex max-w-sm items-end justify-center gap-2">
          <span className="text-6xl font-bold tabular-nums">{attempt.score}</span>
          <span className="pb-2 text-2xl text-muted-foreground">/ {attempt.total}</span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          คิดเป็น {percent.toFixed(2)}% · เกณฑ์ผ่าน {attempt.round.passPercent}%
        </p>
        <p className="mt-1 text-xs text-muted-foreground">ส่งเมื่อ {formatThaiDate(attempt.submittedAt ?? attempt.startedAt, { withTime: true })}</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {attempt.certificate ? (
            <Link href={`/certificates/${attempt.certificate.number}`} className={buttonVariants({ size: "lg" })}>
              <Award /> พิมพ์เกียรติบัตร
            </Link>
          ) : (
            <Link href="/exam" className={buttonVariants({ size: "lg" })}>
              <RotateCcw /> กลับหน้าแบบทดสอบ
            </Link>
          )}
          <Link href="/learn" className={buttonVariants({ size: "lg", variant: "outline" })}>ทบทวนเนื้อหา</Link>
        </div>
      </div>

      {attempt.round.showAnswers && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">เฉลยและคำตอบของคุณ</h2>
          <ol className="mt-4 space-y-4">
            {attempt.items.map((it) => {
              const s = questionSnapshotSchema.parse(it.snapshot);
              const byId = new Map(s.choices.map((c) => [c.id, c]));
              return (
                <li key={it.id} className="rounded-xl border p-4">
                  <p className="flex gap-2 font-medium">
                    {it.isCorrect ? <CheckCircle2 className="size-5 shrink-0 text-emerald-600" /> : <XCircle className="size-5 shrink-0 text-red-500" />}
                    {it.order}. {s.text}
                  </p>
                  <ul className="mt-3 space-y-1 pl-7 text-sm">
                    {it.choiceOrder.map((cid, i) => {
                      const c = byId.get(cid);
                      if (!c) return null;
                      return (
                        <li key={cid} className={cn(c.isCorrect && "font-semibold text-emerald-700 dark:text-emerald-400", cid === it.selectedChoiceId && !c.isCorrect && "text-red-600 line-through")}>
                          {LETTERS[i]}. {c.text}
                        </li>
                      );
                    })}
                  </ul>
                  {s.explanation && <p className="mt-2 pl-7 text-sm text-muted-foreground">คำอธิบาย: {s.explanation}</p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
