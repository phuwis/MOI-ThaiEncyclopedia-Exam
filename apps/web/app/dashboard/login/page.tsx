import type { Metadata } from "next";
import { LayoutDashboard } from "lucide-react";
import { AdminLoginForm } from "@/components/dashboard/login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบผู้ดูแล", robots: { index: false } };

export default async function AdminLoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const { callbackUrl } = await searchParams;
  return (
    <div className="grid min-h-dvh place-items-center bg-brand-dark px-4">
      <div className="w-full max-w-sm rounded-2xl bg-background p-8 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
            <LayoutDashboard className="size-5" />
          </span>
          <div>
            <h1 className="font-semibold">ระบบหลังบ้าน</h1>
            <p className="text-xs text-muted-foreground">ทดสอบความรู้สารานุกรมไทย</p>
          </div>
        </div>
        <AdminLoginForm callbackUrl={callbackUrl ?? "/dashboard"} />
      </div>
    </div>
  );
}
