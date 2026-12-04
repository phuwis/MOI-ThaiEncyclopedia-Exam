import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { parseBlocks } from "@exam/core";
import { prisma } from "@exam/db";
import { RenderBlocks } from "@/components/blocks/render-blocks";
import { TrackPageView } from "@/components/track-page-view";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

async function getPage(slug: string) {
  return prisma.contentPage.findFirst({ where: { slug, status: "PUBLISHED" } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const page = await getPage((await params).slug);
  return page ? { title: page.title, description: page.summary ?? undefined } : {};
}

export default async function LearnPage({ params }: { params: Params }) {
  const page = await getPage((await params).slug);
  if (!page) notFound();

  const siblings = await prisma.contentPage.findMany({
    where: { status: "PUBLISHED", roundId: page.roundId },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "asc" }],
    select: { slug: true, title: true },
  });
  const idx = siblings.findIndex((s) => s.slug === page.slug);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];

  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 md:px-8">
      <TrackPageView type="CONTENT_VIEW" roundId={page.roundId} pageId={page.id} />
      <Link href="/learn" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> เนื้อหาทั้งหมด
      </Link>
      <RenderBlocks blocks={parseBlocks(page.publishedBlocks)} pageId={page.id} roundId={page.roundId} />

      <nav className="mx-auto mt-14 grid max-w-4xl gap-3 border-t pt-6 sm:grid-cols-2">
        {prev ? (
          <Link href={`/learn/${prev.slug}`} className="rounded-xl border p-4 hover:bg-muted">
            <span className="text-xs text-muted-foreground">ก่อนหน้า</span>
            <p className="font-medium">{prev.title}</p>
          </Link>
        ) : <span />}
        {next ? (
          <Link href={`/learn/${next.slug}`} className="rounded-xl border p-4 text-right hover:bg-muted">
            <span className="text-xs text-muted-foreground">ถัดไป</span>
            <p className="font-medium">{next.title}</p>
          </Link>
        ) : (
          <Link href="/exam" className="flex items-center justify-end gap-2 rounded-xl border border-primary/30 bg-secondary p-4 font-medium text-primary hover:bg-secondary/70">
            ไปทำแบบทดสอบ <ArrowRight className="size-4" />
          </Link>
        )}
      </nav>
    </article>
  );
}
