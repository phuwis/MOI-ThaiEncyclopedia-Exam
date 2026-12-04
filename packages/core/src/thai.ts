const TZ = "Asia/Bangkok";

/** วันที่แบบไทย เช่น 3 ธันวาคม 2569 */
export function formatThaiDate(date: Date, opts: { withTime?: boolean; short?: boolean } = {}): string {
  return new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
    timeZone: TZ,
    day: "numeric",
    month: opts.short ? "short" : "long",
    year: "numeric",
    ...(opts.withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export function toBuddhistYear(gregorianYear: number): number {
  return gregorianYear + 543;
}

export function toGregorianYear(buddhistYear: number): number {
  return buddhistYear - 543;
}

/** ตัวเลขแบบมีคอมมา */
export function formatNumber(n: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(n);
}

/** ช่วงอายุสำหรับสถิติ (ไม่เก็บวันเกิดเต็ม) */
export function ageGroup(birthYear: number | null | undefined, now = new Date()): string {
  if (!birthYear) return "ไม่ระบุ";
  const age = now.getFullYear() - birthYear;
  if (age < 18) return "ต่ำกว่า 18";
  if (age < 25) return "18–24";
  if (age < 35) return "25–34";
  if (age < 45) return "35–44";
  if (age < 60) return "45–59";
  return "60 ขึ้นไป";
}

export const AGE_GROUPS = ["ต่ำกว่า 18", "18–24", "25–34", "35–44", "45–59", "60 ขึ้นไป", "ไม่ระบุ"] as const;
