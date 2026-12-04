import { notFound } from "next/navigation";
import { parseBlocks } from "@exam/core";
import { prisma } from "@exam/db";
import { PageEditor } from "@/components/dashboard/page-editor";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manageContent");
  const [page, rounds] = await Promise.all([
    prisma.contentPage.findUnique({ where: { id: (await params).id } }),
    prisma.examRound.findMany({ orderBy: { year: "desc" }, select: { id: true, title: true } }),
  ]);
  if (!page) notFound();
  const draft = JSON.stringify(page.draftBlocks);
  const published = JSON.stringify(page.publishedBlocks);
  return (
    <PageEditor
      rounds={rounds}
      initial={{
        id: page.id,
        title: page.title,
        slug: page.slug,
        summary: page.summary ?? "",
        coverUrl: page.coverUrl ?? "",
        roundId: page.roundId,
        sortOrder: page.sortOrder,
        blocks: parseBlocks(page.draftBlocks),
      }}
      status={page.status}
      hasUnpublishedChanges={page.status === "PUBLISHED" && draft !== published}
      publishedAt={page.publishedAt?.toISOString() ?? null}
    />
  );
}
