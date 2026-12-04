import "server-only";
import { parseBlocks } from "@exam/core";
import { prisma } from "@exam/db";

/** วิดีโอที่ "ต้องดู" ของรอบนี้ และผู้สอบดูถึง 90% แล้วหรือยัง */
export async function getRequiredContentProgress(roundId: string, examineeId: string) {
  const pages = await prisma.contentPage.findMany({
    where: { roundId, status: "PUBLISHED" },
    select: { id: true, slug: true, title: true, publishedBlocks: true },
  });
  const required = pages.flatMap((p) =>
    parseBlocks(p.publishedBlocks)
      .filter((b) => b.type === "youtube" && b.required)
      .map((b) => ({ blockId: b.id, pageSlug: p.slug, pageTitle: p.title })),
  );
  if (!required.length) return { required, done: new Set<string>(), completed: true };

  const events = await prisma.event.findMany({
    where: { examineeId, type: "VIDEO_PROGRESS", meta: { path: ["percent"], gte: 90 } },
    select: { meta: true },
  });
  const done = new Set(
    events.map((e) => (e.meta as { blockId?: string } | null)?.blockId).filter((x): x is string => Boolean(x)),
  );
  return { required, done, completed: required.every((r) => done.has(r.blockId)) };
}
