"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BOOK, tex } from "./config";

// three.js หนัก ~200KB: โหลดเฉพาะฝั่งเบราว์เซอร์ และเฉพาะหน้าที่ใช้
const Book3DScene = dynamic(() => import("./book-3d-scene"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * หนังสือ 3 มิติ หมุนได้ · ระหว่างโหลด หรือเครื่องที่ไม่รองรับ WebGL จะแสดงภาพปกนิ่งแทน
 */
export function Book3D({ className = "" }: { className?: string }) {
  const [canRender, setCanRender] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setCanRender(hasWebGL());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const on = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <div className={`relative ${className}`}>
      {/* ภาพนิ่ง: แสดงจนกว่าโมเดลพร้อม */}
      <div
        aria-hidden={ready}
        className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={tex("front")}
          alt={`ปกหนังสือ${BOOK.title}`}
          className="h-[78%] w-auto rounded-r-md shadow-2xl shadow-purple-950/30 [transform:perspective(900px)_rotateY(-18deg)]"
        />
      </div>
      {canRender && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <Book3DScene onReady={onReady} reducedMotion={reducedMotion} />
        </div>
      )}
    </div>
  );
}
