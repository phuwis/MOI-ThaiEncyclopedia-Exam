"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn } from "@/auth";

export async function adminLoginAction(_prev: { error?: string; email?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const cb = String(formData.get("callbackUrl") ?? "/dashboard");
  try {
    await signIn("admin", {
      email,
      password: String(formData.get("password") ?? ""),
      redirect: false,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return { email, error: e.type === "CredentialsSignin" && (e as { code?: string }).code === "suspended" ? "บัญชีนี้ถูกระงับ" : "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
    }
    throw e;
  }
  redirect(cb.startsWith("/dashboard") ? cb : "/dashboard");
}
