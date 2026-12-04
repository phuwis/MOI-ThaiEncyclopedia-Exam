import Link from "next/link";
import { ArrowRight, Award, BookOpen, ClipboardCheck, Clock, Fingerprint, ListChecks, Target } from "lucide-react";
import { formatNumber, formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { buttonVariants, cn } from "@exam/ui";
import { getCurrentRound, roundState } from "@/lib/rounds";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: BookOpen, title: "ศึกษาเนื้อหา", body: "อ่านสรุปและดูวิดีโอจากหนังสือสารานุกรมไทย" },
  { icon: Fingerprint, title: "เข้าสู่ระบบด้วย ThaID", body: "ยืนยันตัวตนผ่านแอป ThaID ของกรมการปกครอง" },
  { icon: ClipboardCheck, title: "ทำแบบทดสอบ", body: "ระบบบันทึกคำตอบอัตโนมัติ รู้ผลทันทีเมื่อส่ง" },
  { icon: Award, title: "รับเกียรติบัตร", body: "สอบผ่านพิมพ์เกียรติบัตรได้ทันทีและย้อนหลัง" },
];

export default async function HomePage() {
  const round = await getCurrentRound();
  const passed = round ? await prisma.certificate.count({ where: { roundId: round.id, revokedAt: null } }) : 0;
  const state = round ? roundState(round) : null;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-brand-dark text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(201,162,39,0.25),transparent_60%)]" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:py-24 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="text-sm font-medium text-accent">{round ? `ประจำปี ${round.year}` : "ทดสอบความรู้ออนไลน์"}</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
              ทดสอบความรู้
              <br />
              <span className="text-accent">สารานุกรมไทย</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/75">
              {round?.description ?? "ศึกษาองค์ความรู้จากหนังสือสารานุกรมไทย ทำแบบทดสอบ และรับเกียรติบัตรจากกระทรวงมหาดไทย"}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/exam" className={cn(buttonVariants({ size: "lg" }), "bg-accent text-brand-dark hover:bg-accent/90")}>
                เริ่มทำแบบทดสอบ <ArrowRight />
              </Link>
              <Link href="/learn" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "border-white/30 bg-transparent text-white hover:bg-white/10")}>
                ศึกษาเนื้อหาก่อน
              </Link>
            </div>
          </div>

          {round && (
            <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur">
              <p className="text-sm text-white/60">สถานะรอบสอบ</p>
              <p className="mt-1 text-xl font-semibold">
                {state === "open" && "เปิดให้ทำแบบทดสอบ"}
                {state === "upcoming" && `เปิดสอบ ${formatThaiDate(round.opensAt)}`}
                {state === "closed" && "ปิดรับการทดสอบแล้ว"}
              </p>
              <p className="text-sm text-white/60">
                {formatThaiDate(round.opensAt, { short: true })} – {formatThaiDate(round.closesAt, { short: true })}
              </p>
              <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/5 p-3">
                  <ListChecks className="mx-auto size-5 text-accent" />
                  <dt className="mt-1 text-xs text-white/60">จำนวนข้อ</dt>
                  <dd className="font-semibold">{round.questionCount}</dd>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <Target className="mx-auto size-5 text-accent" />
                  <dt className="mt-1 text-xs text-white/60">เกณฑ์ผ่าน</dt>
                  <dd className="font-semibold">{round.passPercent}%</dd>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <Clock className="mx-auto size-5 text-accent" />
                  <dt className="mt-1 text-xs text-white/60">เวลา</dt>
                  <dd className="font-semibold">{round.timeLimitMinutes ? `${round.timeLimitMinutes} นาที` : "ไม่จำกัด"}</dd>
                </div>
              </dl>
              {passed > 0 && (
                <p className="mt-4 text-center text-sm text-white/70">
                  ผ่านการทดสอบแล้ว <span className="font-semibold text-accent">{formatNumber(passed)}</span> คน
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-semibold">รับเกียรติบัตรใน 4 ขั้นตอน</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border bg-card p-6 shadow-sm">
              <span className="absolute right-5 top-4 text-4xl font-bold text-muted">{i + 1}</span>
              <s.icon className="size-8 text-primary" />
              <p className="mt-4 font-semibold">{s.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
