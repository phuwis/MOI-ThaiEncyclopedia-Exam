"use server";

import { revalidatePath } from "next/cache";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { env } from "@/lib/env";
import { requireAdmin } from "@/lib/session";
import { saveUpload } from "@/lib/storage";

export async function uploadMediaAction(_prev: { error?: string; ok?: number } | undefined, fd: FormData) {
  const admin = await requireAdmin("manageContent");
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { error: "กรุณาเลือกไฟล์" };
  try {
    for (const f of files) {
      const asset = await saveUpload(f);
      await audit(admin.id, "upload", "MediaAsset", asset.id, { filename: f.name });
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/dashboard/media");
  return { ok: files.length };
}

export async function deleteMediaAction(fd: FormData) {
  const admin = await requireAdmin("manageContent");
  const asset = await prisma.mediaAsset.delete({ where: { id: String(fd.get("id")) } });
  await unlink(path.resolve(process.cwd(), env.storageDir, asset.key)).catch(() => {});
  await audit(admin.id, "delete", "MediaAsset", asset.id, { filename: asset.filename });
  revalidatePath("/dashboard/media");
}
