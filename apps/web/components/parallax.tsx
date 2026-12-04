"use client";

import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * เอฟเฟกต์ parallax ฝั่งหน้าผู้สอบ (เบา ไม่ใช้ไลบรารี)
 *
 * - <Parallax speed>  เลื่อนตามการ scroll ด้วยความเร็วต่างจากหน้า
 *     speed > 0 = อยู่ลึก (เคลื่อนช้ากว่าหน้า) · speed < 0 = อยู่ใกล้ (เคลื่อนเร็วกว่า)
 *     axis="x" = เลื่อนแนวนอนตามการ scroll (ใช้กับแถบชั้นหนังสือ)
 * - <PointerDepth>    ตั้งค่า --px / --py (-1..1) ตามตำแหน่งเมาส์ ให้ลูกใช้ `translate` ขยับตาม
 * - <Reveal>          ค่อยๆ ปรากฏเมื่อเลื่อนมาถึง (CSS อยู่ใน globals.css)
 *
 * ทั้งหมดปิดเองเมื่อผู้ใช้ตั้งค่า "ลดการเคลื่อนไหว" (prefers-reduced-motion)
 * บนจอเล็กระยะเคลื่อนลดลงครึ่งหนึ่ง เพื่อไม่ให้ลายตาและประหยัดแบตเตอรี่
 */

type Item = {
  outer: HTMLElement;
  inner: HTMLElement;
  speed: number;
  axis: "x" | "y";
  max: number;
  visible: boolean;
};

const items = new Set<Item>();
let raf = 0;
let listening = false;
let io: IntersectionObserver | null = null;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function update() {
  raf = 0;
  const vh = window.innerHeight;
  const factor = window.innerWidth < 768 ? 0.5 : 1;
  for (const it of items) {
    if (!it.visible) continue;
    // วัดจากกล่องนอก (ไม่ถูก transform) จึงไม่เกิดการคำนวณวนกลับ
    const r = it.outer.getBoundingClientRect();
    const delta = r.top + r.height / 2 - vh / 2;
    const v = Math.max(-it.max, Math.min(it.max, -delta * it.speed * factor));
    it.inner.style.transform = it.axis === "x" ? `translate3d(${v.toFixed(1)}px,0,0)` : `translate3d(0,${v.toFixed(1)}px,0)`;
  }
}

const schedule = () => {
  if (!raf) raf = requestAnimationFrame(update);
};

function register(it: Item) {
  items.add(it);
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) for (const x of items) if (x.outer === e.target) x.visible = e.isIntersecting;
        schedule();
      },
      { rootMargin: "25% 0px" },
    );
  }
  io.observe(it.outer);
  if (!listening) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    listening = true;
  }
  schedule();
}

function unregister(it: Item) {
  items.delete(it);
  io?.unobserve(it.outer);
  if (items.size === 0 && listening) {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    listening = false;
  }
}

export function Parallax({
  speed = 0.15,
  axis = "y",
  max = 160,
  className,
  innerClassName,
  style,
  children,
}: {
  speed?: number;
  axis?: "x" | "y";
  /** ระยะเลื่อนสูงสุด (px) */
  max?: number;
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!outer.current || !inner.current || reducedMotion()) return;
    const it: Item = {
      outer: outer.current,
      inner: inner.current,
      speed,
      axis,
      max,
      visible: true,
    };
    register(it);
    const el = inner.current;
    return () => {
      unregister(it);
      el.style.transform = "";
    };
  }, [speed, axis, max]);

  return (
    <div ref={outer} className={className} style={style}>
      <div ref={inner} className={innerClassName ?? "size-full will-change-transform"}>
        {children}
      </div>
    </div>
  );
}

/** ตั้ง --px / --py ตามเมาส์ (เฉพาะอุปกรณ์ที่มีเมาส์) — ลูกใช้ เช่น [translate:calc(var(--px,0)*24px)_calc(var(--py,0)*16px)] */
export function PointerDepth({ className, children }: { className?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      frame = 0;
    const loop = () => {
      // เคลื่อนแบบหน่วง (ease) ให้นุ่ม
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.setProperty("--px", x.toFixed(3));
      el.style.setProperty("--py", y.toFixed(3));
      frame = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      ty = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      if (!frame) frame = requestAnimationFrame(loop);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

let revealIO: IntersectionObserver | null = null;

/** ค่อยๆ ปรากฏ (เลื่อนขึ้น + จางเข้า) เมื่อเลื่อนมาถึง · delay เป็น ms ใช้ทำ stagger */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
}: {
  as?: "div" | "li" | "section" | "article";
  delay?: number;
  className?: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!revealIO) {
      revealIO = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              (e.target as HTMLElement).dataset.shown = "";
              revealIO?.unobserve(e.target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
    }
    revealIO.observe(el);
    return () => revealIO?.unobserve(el);
  }, []);

  return createElement(
    Tag,
    {
      ref,
      "data-reveal": "",
      className,
      style: delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined,
    },
    children,
  );
}
