"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUp, Copy, Eye, Loader2, Plus, Save, Send, Trash2 } from "lucide-react";
import { BLOCK_LABELS, newBlock, parseYoutubeId, type ContentBlock, type ContentBlockType } from "@exam/core";
import {
  Alert, Badge, Button, buttonVariants, Card, CardContent, CardHeader, CardTitle, Checkbox, Field, Input, Select, Textarea, cn,
} from "@exam/ui";
import { RenderBlocks } from "@/components/blocks/render-blocks";
import { deletePageAction, savePageAction, unpublishPageAction } from "@/lib/actions/dashboard/content";

type PageValues = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  coverUrl: string;
  roundId: string | null;
  sortOrder: number;
  blocks: ContentBlock[];
};

/** แก้ไขฟิลด์ของบล็อกแต่ละประเภท */
function BlockFields({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const set = <K extends string>(key: K, value: unknown) => onChange({ ...block, [key]: value } as ContentBlock);
  switch (block.type) {
    case "hero":
      return (
        <div className="grid gap-3">
          <Input placeholder="ข้อความเล็กด้านบน (เช่น บทที่ 1)" value={block.eyebrow} onChange={(e) => set("eyebrow", e.target.value)} />
          <Input placeholder="หัวข้อ" value={block.title} onChange={(e) => set("title", e.target.value)} />
          <Textarea placeholder="คำอธิบาย" value={block.subtitle} onChange={(e) => set("subtitle", e.target.value)} />
          <Input placeholder="URL ภาพพื้นหลัง (ไม่บังคับ)" value={block.imageUrl ?? ""} onChange={(e) => set("imageUrl", e.target.value || null)} />
        </div>
      );
    case "richText":
      return (
        <div className="grid gap-3">
          <Input placeholder="หัวข้อ (ไม่บังคับ)" value={block.heading} onChange={(e) => set("heading", e.target.value)} />
          <Textarea rows={8} value={block.body} onChange={(e) => set("body", e.target.value)} />
          <p className="text-xs text-muted-foreground">รองรับ: ## หัวข้อ · **ตัวหนา** · *ตัวเอียง* · - รายการ · 1. รายการ · [ข้อความ](https://ลิงก์) · เว้นบรรทัดว่างเพื่อขึ้นย่อหน้าใหม่</p>
        </div>
      );
    case "youtube": {
      const vid = parseYoutubeId(block.video);
      return (
        <div className="grid gap-3">
          <Input placeholder="ลิงก์ YouTube" value={block.video} onChange={(e) => set("video", e.target.value)} />
          {block.video && !vid && <p className="text-xs text-red-600">ลิงก์ YouTube ไม่ถูกต้อง</p>}
          <Input placeholder="ชื่อวิดีโอ" value={block.title} onChange={(e) => set("title", e.target.value)} />
          <Input placeholder="คำบรรยายใต้วิดีโอ" value={block.caption} onChange={(e) => set("caption", e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={block.required} onChange={(e) => set("required", e.target.checked)} /> ต้องดูให้จบก่อนสอบ (เมื่อรอบสอบเปิดใช้ตัวเลือกนี้)
          </label>
        </div>
      );
    }
    case "image":
      return (
        <div className="grid gap-3">
          <Input placeholder="URL รูปภาพ (คัดลอกจากคลังสื่อ)" value={block.url} onChange={(e) => set("url", e.target.value)} />
          <Input placeholder="คำอธิบายภาพสำหรับผู้พิการทางสายตา (alt)" value={block.alt} onChange={(e) => set("alt", e.target.value)} />
          <Input placeholder="คำบรรยายใต้ภาพ" value={block.caption} onChange={(e) => set("caption", e.target.value)} />
        </div>
      );
    case "callout":
      return (
        <div className="grid gap-3">
          <Select value={block.tone} onChange={(e) => set("tone", e.target.value)}>
            <option value="info">ข้อมูล (ฟ้า)</option>
            <option value="tip">เคล็ดลับ (เหลือง)</option>
            <option value="warning">คำเตือน (แดง)</option>
          </Select>
          <Input placeholder="หัวข้อ" value={block.title} onChange={(e) => set("title", e.target.value)} />
          <Textarea value={block.body} onChange={(e) => set("body", e.target.value)} />
        </div>
      );
    case "cards":
      return (
        <div className="grid gap-3">
          <Input placeholder="หัวข้อส่วน" value={block.heading} onChange={(e) => set("heading", e.target.value)} />
          {block.items.map((it, i) => (
            <div key={i} className="grid gap-2 rounded-lg border p-3">
              <div className="flex gap-2">
                <Input placeholder="หัวข้อการ์ด" value={it.title} onChange={(e) => set("items", block.items.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <Button type="button" variant="ghost" size="icon" onClick={() => set("items", block.items.filter((_, j) => j !== i))} aria-label="ลบการ์ด"><Trash2 /></Button>
              </div>
              <Textarea rows={2} placeholder="รายละเอียด" value={it.body} onChange={(e) => set("items", block.items.map((x, j) => (j === i ? { ...x, body: e.target.value } : x)))} />
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => set("items", [...block.items, { title: "", body: "" }])}><Plus /> เพิ่มการ์ด</Button>
        </div>
      );
    case "quote":
      return (
        <div className="grid gap-3">
          <Textarea placeholder="ข้อความ" value={block.text} onChange={(e) => set("text", e.target.value)} />
          <Input placeholder="ที่มา" value={block.cite} onChange={(e) => set("cite", e.target.value)} />
        </div>
      );
    case "cta":
      return (
        <div className="grid gap-3">
          <Input placeholder="หัวข้อ" value={block.title} onChange={(e) => set("title", e.target.value)} />
          <Input placeholder="รายละเอียด" value={block.body} onChange={(e) => set("body", e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input placeholder="ข้อความปุ่ม" value={block.buttonLabel} onChange={(e) => set("buttonLabel", e.target.value)} />
            <Input placeholder="ลิงก์ เช่น /exam" value={block.href} onChange={(e) => set("href", e.target.value)} />
          </div>
        </div>
      );
  }
}

export function PageEditor({
  initial,
  rounds,
  status,
  hasUnpublishedChanges,
  publishedAt,
}: {
  initial: PageValues;
  rounds: { id: string; title: string }[];
  status: "DRAFT" | "PUBLISHED";
  hasUnpublishedChanges: boolean;
  publishedAt: string | null;
}) {
  const [page, setPage] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "destructive"; text: string } | null>(
    hasUnpublishedChanges ? { tone: "destructive", text: "ฉบับร่างมีการแก้ไขที่ยังไม่ได้เผยแพร่" } : null,
  );
  const [showPreview, setShowPreview] = useState(false);
  const [adding, setAdding] = useState<ContentBlockType>("richText");
  const [pending, start] = useTransition();

  const update = (patch: Partial<PageValues>) => {
    setPage((p) => ({ ...p, ...patch }));
    setDirty(true);
  };
  const setBlocks = (fn: (b: ContentBlock[]) => ContentBlock[]) => update({ blocks: fn(page.blocks) });
  const move = (i: number, d: -1 | 1) =>
    setBlocks((bs) => {
      const out = [...bs];
      const j = i + d;
      if (j < 0 || j >= out.length) return out;
      [out[i], out[j]] = [out[j]!, out[i]!];
      return out;
    });

  const save = (publish: boolean) =>
    start(async () => {
      const res = await savePageAction({
        ...page,
        summary: page.summary || null,
        coverUrl: page.coverUrl || null,
        publish,
      });
      if (res.ok) {
        setDirty(false);
        setMessage({ tone: "success", text: publish ? "เผยแพร่แล้ว" : "บันทึกฉบับร่างแล้ว (หน้าเว็บจริงยังไม่เปลี่ยน)" });
      } else setMessage({ tone: "destructive", text: res.error });
    });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href="/dashboard/content" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft /> เนื้อหาทั้งหมด</Link>
        <h1 className="mr-auto text-xl font-bold">{page.title || "ไม่มีชื่อ"}</h1>
        {status === "PUBLISHED" ? <Badge variant="success">เผยแพร่</Badge> : <Badge variant="secondary">ร่าง</Badge>}
        {dirty && <Badge variant="warning">ยังไม่บันทึก</Badge>}
        <Button variant="outline" onClick={() => setShowPreview((v) => !v)}><Eye /> {showPreview ? "ซ่อนตัวอย่าง" : "ดูตัวอย่าง"}</Button>
        <Button variant="secondary" onClick={() => save(false)} disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Save />} บันทึกร่าง</Button>
        <Button onClick={() => save(true)} disabled={pending}><Send /> เผยแพร่</Button>
      </div>
      {message && <Alert variant={message.tone} className="mb-4">{message.text}</Alert>}

      <div className={cn("grid gap-6", showPreview && "2xl:grid-cols-2")}>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>ข้อมูลหน้า</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="ชื่อหน้า" className="sm:col-span-2"><Input value={page.title} onChange={(e) => update({ title: e.target.value })} /></Field>
              <Field label="slug" hint={`/learn/${page.slug}`}><Input value={page.slug} onChange={(e) => update({ slug: e.target.value.toLowerCase() })} /></Field>
              <Field label="รอบสอบ">
                <Select value={page.roundId ?? ""} onChange={(e) => update({ roundId: e.target.value || null })}>
                  {rounds.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                  <option value="">ทุกรอบ</option>
                </Select>
              </Field>
              <Field label="คำโปรย (แสดงในรายการ)" className="sm:col-span-2"><Textarea rows={2} value={page.summary} onChange={(e) => update({ summary: e.target.value })} /></Field>
              <Field label="URL ภาพปก"><Input value={page.coverUrl} onChange={(e) => update({ coverUrl: e.target.value })} /></Field>
              <Field label="ลำดับ"><Input type="number" value={page.sortOrder} onChange={(e) => update({ sortOrder: Number(e.target.value) })} /></Field>
            </CardContent>
          </Card>

          {page.blocks.map((b, i) => (
            <Card key={b.id}>
              <CardHeader className="flex-row items-center gap-2 pb-3">
                <span className="mr-auto text-sm font-medium">{i + 1}. {BLOCK_LABELS[b.type]}</span>
                <Button type="button" variant="ghost" size="icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label="เลื่อนขึ้น"><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon" onClick={() => move(i, 1)} disabled={i === page.blocks.length - 1} aria-label="เลื่อนลง"><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="ทำสำเนา" onClick={() => setBlocks((bs) => [...bs.slice(0, i + 1), { ...structuredClone(b), id: crypto.randomUUID().slice(0, 8) }, ...bs.slice(i + 1)])}><Copy /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="ลบบล็อก" onClick={() => setBlocks((bs) => bs.filter((x) => x.id !== b.id))}><Trash2 className="text-destructive" /></Button>
              </CardHeader>
              <CardContent>
                <BlockFields block={b} onChange={(nb) => setBlocks((bs) => bs.map((x) => (x.id === b.id ? nb : x)))} />
              </CardContent>
            </Card>
          ))}

          <div className="flex gap-2 rounded-xl border border-dashed p-4">
            <Select value={adding} onChange={(e) => setAdding(e.target.value as ContentBlockType)} className="w-auto">
              {(Object.keys(BLOCK_LABELS) as ContentBlockType[]).map((t) => <option key={t} value={t}>{BLOCK_LABELS[t]}</option>)}
            </Select>
            <Button type="button" variant="outline" onClick={() => setBlocks((bs) => [...bs, newBlock(adding, crypto.randomUUID().slice(0, 8))])}>
              <Plus /> เพิ่มบล็อก
            </Button>
          </div>

          <div className="flex flex-wrap justify-between gap-2 border-t pt-6">
            <form action={deletePageAction} onSubmit={(e) => { if (!confirm("ลบหน้านี้ถาวร?")) e.preventDefault(); }}>
              <input type="hidden" name="id" value={page.id} />
              <Button variant="ghost" className="text-destructive"><Trash2 /> ลบหน้า</Button>
            </form>
            {status === "PUBLISHED" && (
              <div className="flex items-center gap-2">
                {publishedAt && <a href={`/learn/${initial.slug}`} target="_blank" className="text-sm text-primary underline">ดูหน้าจริง</a>}
                <form action={unpublishPageAction}>
                  <input type="hidden" name="id" value={page.id} />
                  <Button variant="outline">ยกเลิกการเผยแพร่</Button>
                </form>
              </div>
            )}
          </div>
        </div>

        {showPreview && (
          <div className="h-fit rounded-xl border bg-background p-6 2xl:sticky 2xl:top-8 2xl:max-h-[calc(100dvh-4rem)] 2xl:overflow-y-auto">
            <p className="mb-4 text-xs font-medium uppercase text-muted-foreground">ตัวอย่าง (ฉบับร่าง)</p>
            <RenderBlocks blocks={page.blocks} pageId={page.id} roundId={page.roundId} preview />
          </div>
        )}
      </div>
    </div>
  );
}
