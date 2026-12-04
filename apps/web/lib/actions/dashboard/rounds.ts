"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { certificateTemplateSchema } from "@exam/core";
import { prisma } from "@exam/db";
import { audit } from "@/lib/audit";
import { fromLocalInput } from "@/lib/datetime";
import { requireAdmin } from "@/lib/session";

const optInt = z.preprocess((v) => (v === "" || v === null ? null : Number(v)), z.number().int().min(1).nullable());

const roundSchema = z
  .object({
    year: z.coerce.number().int().min(2560).max(2700),
    slug: z.string().trim().regex(/^[a-z0-9-]+$/, "ใช้ a-z 0-9 และ - เท่านั้น"),
    title: z.string().trim().min(1, "กรุณาใส่ชื่อรอบ"),
    description: z.string().trim().optional(),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
    opensAt: z.string().min(1),
    closesAt: z.string().min(1),
    questionCount: z.coerce.number().int().min(1).max(200),
    passPercent: z.coerce.number().int().min(1).max(100),
    timeLimitMinutes: optInt,
    maxAttempts: optInt,
    cooldownMinutes: z.coerce.number().int().min(0),
    shuffleChoices: z.boolean(),
    showAnswers: z.boolean(),
    requireContent: z.boolean(),
  })
  .refine((v) => fromLocalInput(v.closesAt) > fromLocalInput(v.opensAt), { message: "เวลาปิดต้องหลังเวลาเปิด", path: ["closesAt"] });

function readCertificate(fd: FormData) {
  const signers = [1, 2, 3]
    .map((i) => ({
      name: String(fd.get(`signer${i}Name`) ?? "").trim(),
      title: String(fd.get(`signer${i}Title`) ?? "").trim(),
      signatureUrl: String(fd.get(`signer${i}Sig`) ?? "").trim() || null,
    }))
    .filter((s) => s.name);
  return certificateTemplateSchema.parse({
    heading: fd.get("certHeading") || undefined,
    issuer: fd.get("certIssuer") || undefined,
    preamble: fd.get("certPreamble") || undefined,
    body: fd.get("certBody") || undefined,
    signers: signers.length ? signers : undefined,
    backgroundUrl: String(fd.get("certBackground") ?? "").trim() || null,
    logoUrl: String(fd.get("certLogo") ?? "").trim() || null,
    accentColor: fd.get("certAccent") || undefined,
    showScore: fd.get("certShowScore") === "on",
  });
}

export type FormState = { error?: string; ok?: boolean } | undefined;

export async function saveRoundAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin("manageExams");
  const id = String(fd.get("id") ?? "");
  const parsed = roundSchema.safeParse({
    ...Object.fromEntries(fd),
    shuffleChoices: fd.get("shuffleChoices") === "on",
    showAnswers: fd.get("showAnswers") === "on",
    requireContent: fd.get("requireContent") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues.map((i) => i.message).join(", ") };

  const { opensAt, closesAt, ...rest } = parsed.data;
  const data = {
    ...rest,
    description: rest.description || null,
    opensAt: fromLocalInput(opensAt),
    closesAt: fromLocalInput(closesAt),
    certificate: readCertificate(fd),
  };

  try {
    if (id) {
      await prisma.examRound.update({ where: { id }, data });
      await audit(admin.id, "update", "ExamRound", id, { status: data.status });
    } else {
      const created = await prisma.examRound.create({ data });
      await audit(admin.id, "create", "ExamRound", created.id);
      redirect(`/dashboard/rounds/${created.id}?saved=1`);
    }
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: "slug นี้ถูกใช้แล้ว" };
    throw e;
  }
  revalidatePath("/dashboard/rounds");
  return { ok: true };
}
