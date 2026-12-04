/** สุ่มแบบกำหนด seed ได้ (mulberry32) — ใช้ใน test และเมื่ออยากให้ผลซ้ำได้ */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** สุ่มจาก Web Crypto (ใช้ตอนสอบจริง เดาลำดับไม่ได้) — ใช้ได้ทั้ง Node 20+ และเบราว์เซอร์ */
export function cryptoRandom(): number {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]! / 4294967296;
}

/** Fisher–Yates คืน array ใหม่ */
export function shuffle<T>(items: readonly T[], rand: () => number = cryptoRandom): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * เลือกข้อสอบ n ข้อจากคลัง
 * ถ้ามีหมวด จะกระจายให้ทุกหมวดได้สัดส่วนใกล้เคียงกัน (stratified)
 */
export function pickQuestions<T extends { id: string; category?: string | null }>(
  pool: readonly T[],
  n: number,
  rand: () => number = cryptoRandom,
): T[] {
  if (n >= pool.length) return shuffle(pool, rand);

  const groups = new Map<string, T[]>();
  for (const q of pool) {
    const key = q.category ?? "";
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  if (groups.size <= 1) return shuffle(pool, rand).slice(0, n);

  // แบ่งโควตาตามสัดส่วน แล้วเติมส่วนที่ขาดแบบสุ่ม
  const picked: T[] = [];
  const leftovers: T[] = [];
  for (const items of groups.values()) {
    const quota = Math.floor((items.length / pool.length) * n);
    const s = shuffle(items, rand);
    picked.push(...s.slice(0, quota));
    leftovers.push(...s.slice(quota));
  }
  picked.push(...shuffle(leftovers, rand).slice(0, n - picked.length));
  return shuffle(picked, rand);
}

const BASE32 = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ตัด I O 0 1 ที่สับสนง่าย

/** รหัสสุ่มอ่านง่าย เช่น รหัสตรวจสอบใบประกาศ */
export function randomCode(length = 10): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(length));
  let out = "";
  for (let i = 0; i < length; i++) out += BASE32[bytes[i]! % BASE32.length];
  return out;
}
