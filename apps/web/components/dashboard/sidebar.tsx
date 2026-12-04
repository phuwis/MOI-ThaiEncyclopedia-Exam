"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3, CalendarRange, FileQuestion, History, Image as ImageIcon, LayoutDashboard, Newspaper, ShieldCheck, Users,
} from "lucide-react";
import { cn } from "@exam/ui";

const ICONS = {
  overview: LayoutDashboard,
  rounds: CalendarRange,
  questions: FileQuestion,
  examinees: Users,
  content: Newspaper,
  media: ImageIcon,
  analytics: BarChart3,
  admins: ShieldCheck,
  audit: History,
} as const;

export type NavItem = { href: string; label: string; icon: keyof typeof ICONS };

export function Sidebar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {items.map((it) => {
        const Icon = ICONS[it.icon];
        const active = it.href === "/dashboard" ? pathname === it.href : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              active ? "bg-white/15 font-medium text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-4" /> {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
