import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, LogOut, Menu } from "lucide-react";
import { Button } from "@exam/ui";
import { Sidebar, type NavItem } from "@/components/dashboard/sidebar";
import { adminLogout } from "@/lib/actions/auth";
import { can, requireAdmin, ROLE_LABELS, type Permission } from "@/lib/session";

export const metadata: Metadata = { title: { default: "หลังบ้าน", template: "%s | หลังบ้าน" }, robots: { index: false } };

const NAV: (NavItem & { permission?: Permission })[] = [
  { href: "/dashboard", label: "ภาพรวม", icon: "overview" },
  { href: "/dashboard/rounds", label: "รอบสอบ & เกียรติบัตร", icon: "rounds", permission: "manageExams" },
  { href: "/dashboard/questions", label: "คลังข้อสอบ", icon: "questions", permission: "manageExams" },
  { href: "/dashboard/examinees", label: "ผู้สอบ", icon: "examinees", permission: "manageExaminees" },
  { href: "/dashboard/content", label: "เนื้อหา", icon: "content", permission: "manageContent" },
  { href: "/dashboard/media", label: "คลังสื่อ", icon: "media", permission: "manageContent" },
  { href: "/dashboard/analytics", label: "สถิติเชิงลึก", icon: "analytics", permission: "viewAnalytics" },
  { href: "/dashboard/admins", label: "ผู้ดูแลระบบ", icon: "admins", permission: "manageAdmins" },
  { href: "/dashboard/audit", label: "บันทึกการใช้งาน", icon: "audit", permission: "viewAudit" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const items = NAV.filter((n) => !n.permission || can(admin.role, n.permission)).map(({ permission: _p, ...n }) => n);

  const sidebar = (
    <div className="flex h-full flex-col gap-6 p-4">
      <Link href="/dashboard" className="px-2 text-white">
        <p className="font-semibold">หลังบ้าน</p>
        <p className="text-xs text-white/60">ทดสอบความรู้สารานุกรมไทย</p>
      </Link>
      <Sidebar items={items} />
      <div className="mt-auto space-y-3 border-t border-white/10 pt-4 text-white">
        <div className="px-2 text-sm">
          <p className="font-medium">{admin.name}</p>
          <p className="text-xs text-white/60">{ROLE_LABELS[admin.role]}</p>
        </div>
        <div className="flex gap-1">
          <Link href="/" target="_blank" className="flex flex-1 items-center gap-2 rounded-lg px-2 py-2 text-xs text-white/70 hover:bg-white/10">
            <ExternalLink className="size-3.5" /> ดูหน้าเว็บ
          </Link>
          <form action={adminLogout}>
            <Button variant="ghost" size="sm" className="text-white/70 hover:bg-white/10 hover:text-white">
              <LogOut /> ออก
            </Button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-muted/40 lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-dvh bg-brand-dark lg:block">{sidebar}</aside>
      <details className="bg-brand-dark lg:hidden">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-white [&::-webkit-details-marker]:hidden">
          <Menu className="size-5" /> เมนู
        </summary>
        {sidebar}
      </details>
      <main className="min-w-0 p-4 sm:p-8">{children}</main>
    </div>
  );
}
