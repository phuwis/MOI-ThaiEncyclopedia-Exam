"use server";

import { signIn, signOut } from "@/auth";

function safeCallback(url: FormDataEntryValue | null, fallback: string) {
  const s = typeof url === "string" ? url : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}

export async function loginWithThaId(formData: FormData) {
  await signIn("thaid", { redirectTo: safeCallback(formData.get("callbackUrl"), "/exam") });
}

export async function logout() {
  await signOut({ redirectTo: "/" });
}

export async function adminLogout() {
  await signOut({ redirectTo: "/dashboard/login" });
}
