import Link from "next/link";
import { ArrowRight, Award, BadgeCheck, BookOpen, ClipboardCheck, Clock, Fingerprint, ListChecks, Target } from "lucide-react";
import { formatNumber, formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { buttonVariants, cn } from "@exam/ui";
import { BookshelfStrip } from "@/components/bookshelf-strip";
import { Book3D } from "@/components/book-3d";
import { BOOK } from "@/components/book-3d/config";
import { MeshBackground } from "@/components/mesh-background";
import { Parallax, PointerDepth, Reveal } from "@/components/parallax";
import { getCurrentRound, roundState } from "@/lib/rounds";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    icon: BookOpen,
    title: "ศึกษาเนื้อหา",
    body: "อ่านสรุปและดูวิดีโอจากหนังสือสารานุกรมไทย",
  },
  {
    icon: Fingerprint,
    title: "เข้าสู่ระบบด้วย ThaID",
    body: "ยืนยันตัวตนผ่านแอป ThaID ของกรมการปกครอง",
  },
  {
    icon: ClipboardCheck,
    title: "ทำแบบทดสอบ",
    body: "ระบบบันทึกคำตอบอัตโนมัติ รู้ผลทันทีเมื่อส่ง",
  },
  { icon: Award, title: "รับเกียรติบัตร", body: "สอบผ่านพิมพ์เกียรติบัตรได้ทันทีและย้อนหลัง" },
];

export default async function HomePage() {
  const round = await getCurrentRound();
  const passed = round
    ? await prisma.certificate.count({
        where: { roundId: round.id, revokedAt: null },
      })
    : 0;
  const state = round ? roundState(round) : null;

  return (
    <>
      {/*
        Hero: พื้นหลัง mesh แบบหน้าแรกเว็บห้องสมุด + parallax 3 ชั้น
        ลึกสุด = ก้อนสีเบลอ · กลาง = แสงทองหลังเล่ม · หน้า = ตัวหนังสือ 3 มิติ
      */}
      <PointerDepth className="relative isolate overflow-hidden">
        <MeshBackground />
        <div className="mx-auto grid max-w-6xl gap-6 px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-8 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:py-16">
          <Parallax speed={0.12} max={120} innerClassName="will-change-transform">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-300/60 bg-white/60 px-3 py-1 text-xs font-semibold text-purple-800 backdrop-blur dark:border-purple-400/30 dark:bg-white/5 dark:text-purple-200">
              <span className="size-1.5 rounded-full bg-amber-400" />
              {round ? `ประจำปี ${round.year}` : "ทดสอบความรู้ออนไลน์"}
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.15] tracking-tight sm:text-5xl md:text-[2.75rem] lg:text-6xl">
              ทดสอบความรู้
              <br />
              <span className="bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500 bg-clip-text text-transparent dark:from-purple-300 dark:via-fuchsia-300 dark:to-amber-300">
                สารานุกรมไทย
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {round?.description ?? "ศึกษาองค์ความรู้จากหนังสือสารานุกรมไทย ทำแบบทดสอบ และรับเกียรติบัตรจากกระทรวงมหาดไทย"}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:flex-col lg:flex-row">
              <Link
                href="/exam"
                className={cn(buttonVariants({ size: "lg" }), "w-full rounded-xl shadow-lg shadow-purple-900/20 sm:w-auto md:w-full lg:w-auto")}
              >
                เริ่มทำแบบทดสอบ <ArrowRight />
              </Link>
              <Link
                href="/learn"
                className={cn(
                  buttonVariants({ size: "lg", variant: "outline" }),
                  "w-full rounded-xl bg-white/60 backdrop-blur sm:w-auto md:w-full lg:w-auto dark:bg-white/5",
                )}
              >
                <BookOpen /> ศึกษาเนื้อหาก่อน
              </Link>
            </div>

            {round && (
              <div className="relative mt-8 overflow-hidden rounded-2xl border border-white/60 bg-white/70 p-4 shadow-lg shadow-purple-900/10 backdrop-blur-xl dark:border-white/10 dark:bg-white/5">
                <BookshelfStrip seed={3} className="pointer-events-none absolute inset-x-0 bottom-0 h-8 w-full opacity-[0.1]" />
                <div className="relative flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-bold">
                      <span
                        className={cn(
                          "size-2.5 rounded-full",
                          state === "open" ? "bg-emerald-500" : state === "upcoming" ? "bg-amber-400" : "bg-slate-400",
                        )}
                      />
                      {state === "open" && "เปิดให้ทำแบบทดสอบ"}
                      {state === "upcoming" && `เปิดสอบ ${formatThaiDate(round.opensAt)}`}
                      {state === "closed" && "ปิดรับการทดสอบแล้ว"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatThaiDate(round.opensAt, { short: true })} – {formatThaiDate(round.closesAt, { short: true })}
                      {passed > 0 && (
                        <>
                          {" "}
                          · ผ่านแล้ว <span className="font-semibold text-primary">{formatNumber(passed)}</span> คน
                        </>
                      )}
                    </p>
                  </div>
                  <dl className="flex gap-2 text-center">
                    {[
                      {
                        icon: ListChecks,
                        label: "ข้อ",
                        value: String(round.questionCount),
                      },
                      {
                        icon: Target,
                        label: "เกณฑ์ผ่าน",
                        value: `${round.passPercent}%`,
                      },
                      {
                        icon: Clock,
                        label: "เวลา",
                        value: round.timeLimitMinutes ? `${round.timeLimitMinutes} นาที` : "ไม่จำกัด",
                      },
                    ].map((s) => (
                      <div key={s.label} className="rounded-xl bg-secondary/70 px-3 py-1.5">
                        <dt className="flex items-center justify-center gap-1 text-[11px] text-muted-foreground">
                          <s.icon className="size-3 text-primary" /> {s.label}
                        </dt>
                        <dd className="text-sm font-bold">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            )}
          </Parallax>

          {/* หนังสือ 3 มิติ (ลากเพื่อหมุน) — ลอยเร็วกว่าหน้าเล็กน้อย ให้รู้สึกว่าอยู่ใกล้ */}
          <figure className="relative">
            {/* แสงทองนวลๆ หลังเล่ม (ชั้นกลาง) — เลื่อนช้ากว่าหน้าและขยับตามเมาส์สวนทาง */}
            <Parallax
              speed={0.25}
              max={140}
              className="pointer-events-none absolute inset-0 -z-10"
              innerClassName="grid size-full place-items-center will-change-transform"
            >
              <div
                aria-hidden
                className="relative size-64 sm:size-72 lg:size-80"
                style={{ translate: "calc(var(--px, 0) * -18px) calc(var(--py, 0) * -12px)" }}
              >
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-200/70 via-fuchsia-200/50 to-purple-300/60 blur-2xl dark:from-amber-400/20 dark:via-fuchsia-500/15 dark:to-purple-500/25" />
                <div className="absolute -inset-6 rounded-full border border-purple-400/20 dark:border-purple-300/15" />
                <div className="absolute -inset-14 rounded-full border border-dashed border-amber-500/20" />
              </div>
            </Parallax>
            <Parallax speed={-0.08} max={80} innerClassName="will-change-transform">
              <Book3D className="h-[320px] sm:h-[420px] md:h-[440px] lg:h-[540px]" />
              <figcaption className="-mt-2 text-center text-xs text-muted-foreground">{BOOK.title} · ลากเพื่อหมุนดูรอบเล่ม</figcaption>
            </Parallax>
          </figure>
        </div>
      </PointerDepth>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 md:px-8">
        <Reveal>
          <p className="text-center text-sm font-semibold text-primary">ขั้นตอนการใช้งาน</p>
          <h2 className="mt-1 text-center text-2xl font-bold sm:text-3xl">รับเกียรติบัตรใน 4 ขั้นตอน</h2>
        </Reveal>
        <ol className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal
              as="li"
              key={s.title}
              delay={i * 110}
              className="group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              {/* เลขขั้นตอนเลื่อนช้ากว่าการ์ด (parallax ในการ์ด) */}
              <Parallax speed={0.12} max={14} className="pointer-events-none absolute right-4 top-3" innerClassName="will-change-transform">
                <span className="text-5xl font-bold text-primary/10">{i + 1}</span>
              </Parallax>
              <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 text-amber-200 shadow-sm">
                <s.icon className="size-5" />
              </span>
              <p className="mt-4 font-semibold">{s.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* แถบชั้นหนังสือ: สองชั้นเลื่อนสวนทางกันตามการ scroll */}
      <section className="px-4 pb-6 sm:px-6 md:px-8">
        <Reveal className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-[#2a0e4a] via-brand-dark to-[#12051f] px-6 py-14 text-center text-white shadow-xl shadow-purple-950/20 sm:px-10 sm:py-16 dark:ring-1 dark:ring-white/10">
          <Parallax
            axis="x"
            speed={0.45}
            max={380}
            className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-25"
            innerClassName="h-full w-[calc(100%+760px)] -translate-x-[380px] will-change-transform"
          >
            <BookshelfStrip seed={11} className="h-full w-full" />
          </Parallax>
          <Parallax
            axis="x"
            speed={-0.45}
            max={380}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-25"
            innerClassName="h-full w-[calc(100%+760px)] -translate-x-[380px] will-change-transform"
          >
            <BookshelfStrip seed={23} className="h-full w-full" />
          </Parallax>
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 -z-10 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-purple-500/25 blur-[90px]"
          />

          <p className="text-sm font-semibold text-amber-300">สารานุกรมไทยสำหรับเยาวชน</p>
          <h2 className="mx-auto mt-2 max-w-2xl text-2xl font-bold leading-snug sm:text-3xl">อ่านให้ครบ แล้วมาทดสอบความรู้กัน</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/70 sm:text-base">
            เนื้อหาสรุปและวิดีโอจากหนังสือ พร้อมให้ศึกษาก่อนทำแบบทดสอบ สอบผ่านรับเกียรติบัตรทันที
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/exam" className={cn(buttonVariants({ size: "lg" }), "rounded-xl bg-amber-400 text-purple-950 hover:bg-amber-300")}>
              เริ่มทำแบบทดสอบ <ArrowRight />
            </Link>
            <Link
              href="/verify"
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                "rounded-xl border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white",
              )}
            >
              <BadgeCheck /> ตรวจสอบเกียรติบัตร
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
