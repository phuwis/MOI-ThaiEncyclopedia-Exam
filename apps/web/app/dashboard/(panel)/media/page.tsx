import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { formatThaiDate } from "@exam/core";
import { prisma } from "@exam/db";
import { Button, Card } from "@exam/ui";
import { CopyUrl, MediaUpload } from "@/components/dashboard/media-upload";
import { PageHeader } from "@/components/dashboard/page-header";
import { deleteMediaAction } from "@/lib/actions/dashboard/media";
import { requireAdmin } from "@/lib/session";
import { mediaUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "คลังสื่อ" };
export const dynamic = "force-dynamic";

export default async function MediaPage() {
  await requireAdmin("manageContent");
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageHeader title="คลังสื่อ" description="อัปโหลดภาพสำหรับเนื้อหา ภาพประกอบข้อสอบ พื้นหลัง/ลายเซ็นบนเกียรติบัตร แล้วคัดลอก URL ไปใช้" />
      <Card className="mb-6 p-5"><MediaUpload /></Card>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {assets.map((a) => (
          <Card key={a.id} className="overflow-hidden">
            <div className="grid aspect-square place-items-center bg-[repeating-conic-gradient(#f4f1f8_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(a.key)} alt={a.alt ?? ""} className="max-h-full max-w-full object-contain" loading="lazy" />
            </div>
            <div className="space-y-2 p-3">
              <p className="truncate text-xs font-medium" title={a.filename}>{a.filename}</p>
              <p className="text-[11px] text-muted-foreground">{(a.size / 1024).toFixed(0)} KB · {formatThaiDate(a.createdAt, { short: true })}</p>
              <div className="flex gap-1">
                <CopyUrl url={mediaUrl(a.key)} />
                <form action={deleteMediaAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <Button size="sm" variant="ghost" aria-label="ลบ"><Trash2 className="text-destructive" /></Button>
                </form>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {assets.length === 0 && <p className="py-10 text-center text-muted-foreground">ยังไม่มีไฟล์</p>}
    </>
  );
}
