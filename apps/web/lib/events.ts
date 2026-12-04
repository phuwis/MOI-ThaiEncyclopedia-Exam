import "server-only";
import { cookies, headers } from "next/headers";
import { prisma, type EventType, type Prisma } from "@exam/db";

export const SESSION_COOKIE = "exam_sid";

/** ประเภทอุปกรณ์แบบหยาบจาก user-agent (ไม่เก็บ UA เต็ม) */
export function deviceFromUA(ua: string | null): "mobile" | "tablet" | "desktop" {
  if (!ua) return "desktop";
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

/** บันทึกเหตุการณ์ analytics — ไม่ throw (สถิติพังต้องไม่ทำให้การสอบพัง) */
export async function track(
  type: EventType,
  data: { examineeId?: string | null; roundId?: string | null; path?: string | null; meta?: Prisma.InputJsonObject } = {},
) {
  try {
    const [c, h] = await Promise.all([cookies(), headers()]);
    await prisma.event.create({
      data: {
        type,
        sessionId: c.get(SESSION_COOKIE)?.value ?? null,
        examineeId: data.examineeId ?? null,
        roundId: data.roundId ?? null,
        path: data.path ?? null,
        meta: { device: deviceFromUA(h.get("user-agent")), ...(data.meta ?? {}) },
      },
    });
  } catch (err) {
    console.error("[track]", err);
  }
}
