import { prisma } from "@exam/db";
import { readMedia } from "@/lib/storage";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  const asset = await prisma.mediaAsset.findUnique({ where: { key } });
  if (!asset) return new Response("Not found", { status: 404 });
  const data = await readMedia(key);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": asset.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      // SVG อาจมีสคริปต์ — บังคับไม่ให้รัน
      ...(asset.mimeType === "image/svg+xml" ? { "Content-Security-Policy": "script-src 'none'; sandbox" } : {}),
    },
  });
}
