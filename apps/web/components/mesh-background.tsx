import { Parallax } from "./parallax";

/**
 * พื้นหลังก้อนสีเบลอ (mesh) แบบเดียวกับ section ในหน้าแรกของเว็บห้องสมุด
 * แต่ละก้อนอยู่คนละ "ความลึก": เลื่อนหน้าแล้วขยับช้าเร็วต่างกัน (parallax)
 * และขยับตามเมาส์เล็กน้อยเมื่ออยู่ใน <PointerDepth> (ใช้ค่า --px / --py)
 */
const BLOBS = [
  {
    pos: "-left-[12%] -top-[30%] size-[44rem]",
    color: "bg-purple-400/45 dark:bg-purple-600/25",
    blur: "blur-[100px]",
    speed: 0.35,
    depth: 28,
  },
  {
    pos: "-top-[20%] right-[-10%] size-[36rem]",
    color: "bg-fuchsia-300/45 dark:bg-fuchsia-600/15",
    blur: "blur-[100px]",
    speed: 0.22,
    depth: -20,
  },
  {
    pos: "-bottom-[35%] left-[10%] size-[42rem]",
    color: "bg-sky-300/45 dark:bg-indigo-500/20",
    blur: "blur-[110px]",
    speed: 0.12,
    depth: 16,
  },
  {
    pos: "-bottom-[15%] right-[5%] size-[26rem]",
    color: "bg-amber-200/50 dark:bg-amber-400/10",
    blur: "blur-[90px]",
    speed: 0.28,
    depth: -34,
  },
];

export function MeshBackground({ className = "", parallax = true }: { className?: string; parallax?: boolean }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      {BLOBS.map((b, i) => {
        const blob = (
          <div
            className={`size-full rounded-full ${b.color} ${b.blur}`}
            style={{
              translate: `calc(var(--px, 0) * ${b.depth}px) calc(var(--py, 0) * ${b.depth * 0.6}px)`,
            }}
          />
        );
        return parallax ? (
          <Parallax key={i} speed={b.speed} max={220} className={`absolute ${b.pos}`}>
            {blob}
          </Parallax>
        ) : (
          <div key={i} className={`absolute ${b.pos}`}>
            {blob}
          </div>
        );
      })}
      {/* grain บางๆ ให้ดูไม่แบน */}
      <div className="absolute inset-0 opacity-[0.05] mix-blend-overlay [background-image:url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22160%22><filter id=%22n%22><feTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%222%22/></filter><rect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/></svg>')]" />
    </div>
  );
}
