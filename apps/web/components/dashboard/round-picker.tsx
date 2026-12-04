"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@exam/ui";

/** dropdown เลือกรอบสอบ — เปลี่ยนค่า ?round= ใน URL */
export function RoundPicker({ rounds, value }: { rounds: { id: string; title: string }[]; value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <Select
      aria-label="รอบสอบ"
      className="w-auto min-w-56"
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(params);
        p.set("round", e.target.value);
        p.delete("page");
        router.push(`${pathname}?${p}`);
      }}
    >
      {rounds.map((r) => (
        <option key={r.id} value={r.id}>{r.title}</option>
      ))}
    </Select>
  );
}
