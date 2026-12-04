"use server";

import { redirect } from "next/navigation";
import { prisma } from "@exam/db";
import { requireExaminee } from "@/lib/session";

export async function acceptConsent(formData: FormData) {
  const examinee = await requireExaminee({ allowNoConsent: true });
  if (formData.get("agree") !== "on") redirect("/consent?error=1");
  await prisma.examinee.update({ where: { id: examinee.id }, data: { consentAt: new Date() } });
  const cb = String(formData.get("callbackUrl") ?? "/exam");
  redirect(cb.startsWith("/") && !cb.startsWith("//") ? cb : "/exam");
}
