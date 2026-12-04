import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { prisma } from "@exam/db";
import { getCurrentRound } from "@/lib/rounds";

export const metadata: Metadata = { title: "ศึกษาเนื้อหา" };
export const dynamic = "force-dynamic";

export default async function LearnIndexPage() {
  const round = await getCurrentRound();
  const pages = await prisma.contentPage.findMany({
    where: { status: "PUBLISHED", OR: [{ roundId: round?.id ?? "-" }, { roundId: null }] },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "asc" }],
    select: { id: true, slug: true, title: true, summary: true, coverUrl: true },
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-sm font-medium text-primary">{round ? `สารานุกรมไทย ปี ${round.year}` : "เนื้อหา"}</p>
      <h1 className="mt-1 text-3xl font-bold">ศึกษาเนื้อหาก่อนทำแบบทดสอบ</h1>
      <p className="mt-2 text-muted-foreground">อ่านสรุปและดูวิดีโอประกอบให้ครบ เพื่อเตรียมพร้อมก่อนทำแบบทดสอบ</p>

      {pages.length === 0 ? (
        <p className="mt-10 rounded-xl border border-dashed p-10 text-center text-muted-foreground">ยังไม่มีเนื้อหาที่เผยแพร่</p>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p, i) => (
            <Link key={p.id} href={`/learn/${p.slug}`} className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="relative grid aspect-[16/9] place-items-center bg-secondary">
                {p.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverUrl} alt="" className="size-full object-cover" />
                ) : (
                  <BookOpen className="size-10 text-primary/40" />
                )}
                <span className="absolute left-3 top-3 rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-medium">บทที่ {i + 1}</span>
              </div>
              <div className="p-5">
                <p className="font-semibold group-hover:text-primary">{p.title}</p>
                {p.summary && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.summary}</p>}
                <span className="mt-3 inline-flex items-center gap-1 text-sm text-primary">
                  อ่านต่อ <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
