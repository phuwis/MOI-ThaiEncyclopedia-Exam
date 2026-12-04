"use client";

import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

/**
 * สีกราฟ: ใช้ categorical 3 สีแรกที่ผ่านการตรวจตาบอดสี (ΔE ≥ 8) ตามลำดับคงที่
 * สีส้ม/เขียวคอนทราสต์ต่ำกว่า 3:1 จึงมี legend + ตารางข้อมูลประกอบเสมอ
 */
export const SERIES = ["#257de0", "#f47230", "#00b894"] as const;
const PRIMARY = "#5b2a86";
const AXIS = { fontSize: 11, fill: "#6b6478" };
const GRID = "#ece8f2";

const thaiDay = (iso: string) =>
  new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "Asia/Bangkok" }).format(new Date(`${iso}T00:00:00+07:00`));

function ChartTooltip(props: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; labelFormatter?: (l: string) => string }) {
  if (!props.active || !props.payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium">{props.labelFormatter ? props.labelFormatter(String(props.label)) : props.label}</p>
      {props.payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2">
          <span className="inline-block size-2.5 rounded-full" style={{ background: p.color }} />
          <span className="text-muted-foreground">{p.name}</span>
          <span className="ml-auto font-medium tabular-nums">{p.value.toLocaleString("th-TH")}</span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({
  data,
  series,
}: {
  data: Record<string, number | string>[];
  series: { key: string; label: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="day" tickFormatter={thaiDay} tick={AXIS} tickLine={false} axisLine={false} minTickGap={24} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip content={<ChartTooltip labelFormatter={thaiDay} />} cursor={{ stroke: "#c9c1d6" }} />
        {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={series.length === 1 ? PRIMARY : SERIES[i]}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SimpleBarChart({
  data,
  xKey,
  yKey,
  label,
  height = 220,
  highlight,
}: {
  data: Record<string, number | string>[];
  xKey: string;
  yKey: string;
  label: string;
  height?: number;
  /** ไฮไลต์แท่งที่ index นี้ขึ้นไป (เช่น ช่วงคะแนนที่ผ่าน) */
  highlight?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap={2}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={false} interval={0} />
        <YAxis allowDecimals={false} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f4f1f8" }} />
        <Bar
          dataKey={yKey}
          name={label}
          fill={PRIMARY}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
          shape={(props: unknown) => {
            const p = props as { x: number; y: number; width: number; height: number; index: number };
            const fill = highlight !== undefined && p.index < highlight ? "#c4b2d8" : PRIMARY;
            const r = Math.min(4, p.width / 2, p.height);
            return (
              <path
                d={`M${p.x},${p.y + p.height} V${p.y + r} Q${p.x},${p.y} ${p.x + r},${p.y} H${p.x + p.width - r} Q${p.x + p.width},${p.y} ${p.x + p.width},${p.y + r} V${p.y + p.height} Z`}
                fill={fill}
              />
            );
          }}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
