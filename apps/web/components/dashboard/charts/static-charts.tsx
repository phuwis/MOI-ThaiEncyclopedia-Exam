import { cn } from "@exam/ui";

/** Funnel แนวนอน: % เทียบขั้นแรก และอัตราผ่านจากขั้นก่อนหน้า */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-2.5">
      {steps.map((s, i) => {
        const prev = steps[i - 1]?.value;
        const conv = prev ? (s.value / prev) * 100 : null;
        return (
          <li key={s.label} className="grid grid-cols-[150px_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate text-muted-foreground">{s.label}</span>
            <div className="h-7 rounded-md bg-muted" title={`${s.label}: ${s.value.toLocaleString("th-TH")}`}>
              <div className="h-full rounded-md bg-primary" style={{ width: `${Math.max(0.5, (s.value / top) * 100)}%` }} />
            </div>
            <span className="w-28 text-right tabular-nums">
              <b>{s.value.toLocaleString("th-TH")}</b>
              {conv !== null && <span className="ml-1.5 text-xs text-muted-foreground">({conv.toFixed(0)}%)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const DAYS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];

/** Heatmap วัน × ชั่วโมง (สีเดียวจากอ่อนไปเข้ม) */
export function Heatmap({ grid }: { grid: number[][] }) {
  const max = Math.max(1, ...grid.flat());
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[480px] grid-cols-[32px_repeat(24,1fr)] gap-[2px] text-[10px]">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center text-muted-foreground">{h % 3 === 0 ? `${h}` : ""}</span>
        ))}
        {grid.map((row, d) => (
          <div key={d} className="contents">
            <span className="self-center text-muted-foreground">{DAYS[d]}</span>
            {row.map((v, h) => (
              <span
                key={h}
                title={`${DAYS[d]} ${String(h).padStart(2, "0")}:00 น. — ${v.toLocaleString("th-TH")} ครั้ง`}
                className={cn("aspect-square rounded-[3px]", v === 0 && "bg-muted")}
                style={v ? { background: `color-mix(in oklab, #5b2a86 ${15 + (v / max) * 85}%, #f4f1f8)` } : undefined}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-end gap-2 text-[11px] text-muted-foreground">
        น้อย
        <span className="h-2 w-24 rounded-full bg-[linear-gradient(to_right,#e4dcee,#5b2a86)]" />
        มาก (สูงสุด {max.toLocaleString("th-TH")})
      </div>
    </div>
  );
}

/** แถบแนวนอนในตาราง */
export function InlineBar({ value, max, tone = "primary" }: { value: number; max: number; tone?: "primary" | "good" | "bad" }) {
  const color = tone === "good" ? "bg-emerald-600" : tone === "bad" ? "bg-red-500" : "bg-primary";
  return (
    <div className="h-2 w-full min-w-16 rounded-full bg-muted">
      <div className={cn("h-full rounded-full", color)} style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </div>
  );
}
