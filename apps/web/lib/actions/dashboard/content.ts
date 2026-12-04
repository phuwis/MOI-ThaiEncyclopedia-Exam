"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { contentBlocksSchema, newBlock } from "@exam/core";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/session";

export async function createPageAction(fd: FormData) {
  const admin = await requireAdmin("manageContent");
  const roundId = String(fd.get("roundId") ?? "") || null;
  const slug = `page-${Date.now().toString(36)}`;
  const page = await prisma.contentPage.create({
    data: {
      roundId,
      slug,
      title: "หน้าใหม่",
      draftBlocks: [newBlock("hero", "b1"), newBlock("richText", "b2")],
      sortOrder: await prisma.contentPage.count({ where: { roundId } }),
    },
  });
  await audit(admin.id, "create", "ContentPage", page.id);
  redirect(`/dashboard/content/${page.id}`);
}

const pageSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, "กรุณาใส่ชื่อหน้า"),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/, "slug ใช้ a-z 0-9 และ - เท่านั้น"),
  summary: z.string().trim().nullable(),
  coverUrl: z.string().trim().nullable(),
  roundId: z.string().nullable(),
  sortOrder: z.number().int(),
  blocks: contentBlocksSchema,
});

export type SavePageInput = z.input<typeof pageSchema> & { publish?: boolean };

/** บันทึกฉบับร่าง (publish = true คัดลอกเป็นฉบับเผยแพร่ด้วย) */
export async function savePageAction(input: SavePageInput): Promise<{ ok: true; publishedAt?: string } | { ok: false; error: string }> {
  const admin = await requireAdmin("manageContent");
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") };
  const { id, blocks, ...rest } = parsed.data;
  const now = new Date();
  try {
    await prisma.contentPage.update({
      where: { id },
      data: {
        ...rest,
        summary: rest.summary || null,
        coverUrl: rest.coverUrl || null,
        draftBlocks: blocks,
        ...(input.publish ? { publishedBlocks: blocks, status: "PUBLISHED", publishedAt: now } : {}),
      },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { ok: false, error: "slug นี้ถูกใช้แล้ว" };
    throw e;
  }
  await audit(admin.id, input.publish ? "publish" : "save-draft", "ContentPage", id);
  revalidatePath("/learn", "layout");
  revalidatePath("/dashboard/content");
  return { ok: true, ...(input.publish ? { publishedAt: now.toISOString() } : {}) };
}

export async function unpublishPageAction(fd: FormData) {
  const admin = await requireAdmin("manageContent");
  const id = String(fd.get("id"));
  await prisma.contentPage.update({ where: { id }, data: { status: "DRAFT" } });
  await audit(admin.id, "unpublish", "ContentPage", id);
  revalidatePath("/learn", "layout");
  revalidatePath(`/dashboard/content/${id}`);
}

export async function deletePageAction(fd: FormData) {
  const admin = await requireAdmin("manageContent");
  const id = String(fd.get("id"));
  await prisma.contentPage.delete({ where: { id } });
  await audit(admin.id, "delete", "ContentPage", id);
  revalidatePath("/learn", "layout");
  redirect("/dashboard/content");
}
