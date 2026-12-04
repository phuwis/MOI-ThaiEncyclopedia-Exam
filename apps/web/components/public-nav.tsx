"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BadgeCheck, BookOpen, ClipboardCheck, History, House } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "หน้าแรก", icon: House },
  { href: "/learn", label: "ศึกษาเนื้อหา", icon: BookOpen },
  { href: "/exam", label: "ทำแบบทดสอบ", icon: ClipboardCheck },
  { href: "/history", label: "ประวัติการสอบ", icon: History },
  { href: "/verify", label: "ตรวจสอบเกียรติบัตร", icon: BadgeCheck },
];

/**
 * เมนูใน header ของหน้าผู้สอบ (แบบเดียวกับเว็บห้องสมุด)
 * ไฮไลต์หน้าที่กำลังเปิด · จอเล็กกว่า xl แสดงเฉพาะไอคอน
 */
export function PublicNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="เมนูหลัก" className="flex items-center gap-0.5 sm:gap-1">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-label={label}
            title={label}
            aria-current={active ? "page" : undefined}
            className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors sm:px-2.5 xl:px-3 ${
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-foreground/80 hover:bg-primary/10 hover:text-foreground"
            }`}
          >
            <Icon className="size-4" />
            <span className="hidden xl:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
