import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "@exam/db";
import { auth } from "@/auth";
import { SESSION_COOKIE, deviceFromUA } from "@/lib/events";

/** รับ beacon จากหน้าเว็บ (เฉพาะประเภทที่ client ส่งได้) */
const bodySchema = z.object({
  type: z.enum(["PAGE_VIEW", "CONTENT_VIEW", "VIDEO_PROGRESS"]),
  path: z.string().max(300).optional(),
  roundId: z.string().max(40).nullable().optional(),
  meta: z
    .object({
      pageId: z.string().max(40).optional(),
      videoId: z.string().max(20).optional(),
      blockId: z.string().max(40).optional(),
      percent: z.number().min(0).max(100).optional(),
      referrer: z.string().max(300).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  let sid = req.cookies.get(SESSION_COOKIE)?.value;
  const isNew = !sid;
  sid ??= randomUUID();

  const session = await auth();
  const examineeId = session?.user?.kind === "examinee" ? session.user.id : null;

  await prisma.event
    .create({
      data: {
        type: parsed.data.type,
        sessionId: sid,
        examineeId,
        roundId: parsed.data.roundId ?? null,
        path: parsed.data.path ?? null,
        meta: { device: deviceFromUA(req.headers.get("user-agent")), ...(parsed.data.meta ?? {}) },
      },
    })
    .catch((e) => console.error("[events]", e));

  const res = NextResponse.json({ ok: true });
  if (isNew) {
    res.cookies.set(SESSION_COOKIE, sid, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 180,
      path: "/",
    });
  }
  return res;
}
