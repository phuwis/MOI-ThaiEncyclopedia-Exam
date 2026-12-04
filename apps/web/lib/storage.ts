import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { prisma } from "@exam/db";
import { env } from "./env";

/**
 * เก็บไฟล์อัปโหลดบนดิสก์ (STORAGE_DIR) แล้วเสิร์ฟผ่าน /api/media/...
 * ถ้าจะใช้ Supabase Storage / S3 แบบห้องสมุด ให้เปลี่ยนแค่ไฟล์นี้
 */
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/svg+xml", "svg"],
]);
const MAX_BYTES = 10 * 1024 * 1024;

function root() {
  return path.resolve(process.cwd(), env.storageDir);
}

export async function saveUpload(file: File, alt?: string) {
  const ext = ALLOWED.get(file.type);
  if (!ext) throw new Error("รองรับเฉพาะไฟล์ภาพ JPG, PNG, WEBP, SVG");
  if (file.size > MAX_BYTES) throw new Error("ไฟล์ใหญ่เกิน 10MB");

  const now = new Date();
  const key = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, "0")}/${randomUUID()}.${ext}`;
  const full = path.join(root(), key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, Buffer.from(await file.arrayBuffer()));

  return prisma.mediaAsset.create({
    data: { key, filename: file.name, mimeType: file.type, size: file.size, alt: alt ?? null },
  });
}

export function mediaUrl(key: string) {
  return `/api/media/${key}`;
}

export async function readMedia(key: string) {
  const full = path.resolve(root(), key);
  if (!full.startsWith(root() + path.sep)) return null; // กัน path traversal
  try {
    return await readFile(full);
  } catch {
    return null;
  }
}
