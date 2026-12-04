import { z } from "zod";

/**
 * บล็อกเนื้อหาของหน้า "ศึกษาเนื้อหา" — ผู้ดูแลต่อบล็อกเองได้จาก dashboard
 * แนวเดียวกับหน้า /about ของห้องสมุด แต่เก็บเป็นข้อมูลแทนการเขียนโค้ด
 */
const id = z.string().min(1);

export const heroBlock = z.object({
  id, type: z.literal("hero"),
  eyebrow: z.string().default(""),
  title: z.string(),
  subtitle: z.string().default(""),
  imageUrl: z.string().nullable().default(null),
});

export const richTextBlock = z.object({
  id, type: z.literal("richText"),
  heading: z.string().default(""),
  /** Markdown แบบง่าย: ย่อหน้า, **ตัวหนา**, - รายการ, ## หัวข้อ, [ลิงก์](url) */
  body: z.string(),
});

export const youtubeBlock = z.object({
  id, type: z.literal("youtube"),
  title: z.string().default(""),
  /** URL หรือ video id */
  video: z.string(),
  caption: z.string().default(""),
  /** นับเป็นเนื้อหาที่ต้องดูก่อนสอบ (ใช้กับ requireContent) */
  required: z.boolean().default(false),
});

export const imageBlock = z.object({
  id, type: z.literal("image"),
  url: z.string(),
  alt: z.string().default(""),
  caption: z.string().default(""),
});

export const calloutBlock = z.object({
  id, type: z.literal("callout"),
  tone: z.enum(["info", "tip", "warning"]).default("info"),
  title: z.string().default(""),
  body: z.string(),
});

export const cardsBlock = z.object({
  id, type: z.literal("cards"),
  heading: z.string().default(""),
  items: z.array(z.object({ title: z.string(), body: z.string().default("") })).default([]),
});

export const quoteBlock = z.object({
  id, type: z.literal("quote"),
  text: z.string(),
  cite: z.string().default(""),
});

export const ctaBlock = z.object({
  id, type: z.literal("cta"),
  title: z.string(),
  body: z.string().default(""),
  buttonLabel: z.string().default("เริ่มทำข้อสอบ"),
  href: z.string().default("/exam"),
});

export const contentBlockSchema = z.discriminatedUnion("type", [
  heroBlock, richTextBlock, youtubeBlock, imageBlock, calloutBlock, cardsBlock, quoteBlock, ctaBlock,
]);
export const contentBlocksSchema = z.array(contentBlockSchema);

export type ContentBlock = z.infer<typeof contentBlockSchema>;
export type ContentBlockType = ContentBlock["type"];

export const BLOCK_LABELS: Record<ContentBlockType, string> = {
  hero: "ส่วนหัว (Hero)",
  richText: "ข้อความ",
  youtube: "วิดีโอ YouTube",
  image: "รูปภาพ",
  callout: "กล่องเน้น",
  cards: "การ์ด",
  quote: "คำคม/อ้างอิง",
  cta: "ปุ่มชวนทำข้อสอบ",
};

/** อ่านบล็อกจาก JSON อย่างปลอดภัย: บล็อกที่เสียจะถูกข้าม */
export function parseBlocks(value: unknown): ContentBlock[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((b) => {
    const r = contentBlockSchema.safeParse(b);
    return r.success ? [r.data] : [];
  });
}

/** ดึง video id จาก URL YouTube หลายรูปแบบ */
export function parseYoutubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.hostname === "youtu.be") return u.pathname.slice(1, 12) || null;
    if (u.hostname.endsWith("youtube.com") || u.hostname.endsWith("youtube-nocookie.com")) {
      const v = u.searchParams.get("v");
      if (v) return v.slice(0, 11);
      const m = u.pathname.match(/\/(embed|shorts|live)\/([\w-]{11})/);
      if (m) return m[2]!;
    }
  } catch {
    /* ไม่ใช่ URL */
  }
  return null;
}

export function newBlock(type: ContentBlockType, blockId: string): ContentBlock {
  switch (type) {
    case "hero": return { id: blockId, type, eyebrow: "", title: "หัวข้อ", subtitle: "", imageUrl: null };
    case "richText": return { id: blockId, type, heading: "", body: "พิมพ์เนื้อหาที่นี่" };
    case "youtube": return { id: blockId, type, title: "", video: "", caption: "", required: false };
    case "image": return { id: blockId, type, url: "", alt: "", caption: "" };
    case "callout": return { id: blockId, type, tone: "info", title: "", body: "" };
    case "cards": return { id: blockId, type, heading: "", items: [{ title: "หัวข้อ", body: "" }] };
    case "quote": return { id: blockId, type, text: "", cite: "" };
    case "cta": return { id: blockId, type, title: "พร้อมแล้วหรือยัง?", body: "", buttonLabel: "เริ่มทำข้อสอบ", href: "/exam" };
  }
}
