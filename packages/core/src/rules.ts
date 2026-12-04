/** กติกาว่าผู้สอบเริ่มสอบได้หรือไม่ — ใช้ทั้งหน้าเว็บ (แสดงปุ่ม) และตอนสร้าง attempt จริง */

export type RoundRules = {
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  opensAt: Date;
  closesAt: Date;
  maxAttempts: number | null;
  cooldownMinutes: number;
  requireContent: boolean;
};

export type AttemptSummary = {
  status: "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";
  passed: boolean | null;
  startedAt: Date;
  submittedAt: Date | null;
  expiresAt: Date | null;
};

export type StartCheck =
  | { ok: true; resumeAttempt?: false }
  | { ok: true; resumeAttempt: true }
  | {
      ok: false;
      code:
        | "NOT_PUBLISHED"
        | "NOT_OPEN_YET"
        | "CLOSED"
        | "ALREADY_PASSED"
        | "MAX_ATTEMPTS"
        | "COOLDOWN"
        | "CONTENT_REQUIRED"
        | "SUSPENDED";
      message: string;
      retryAt?: Date;
    };

export function checkCanStart(input: {
  round: RoundRules;
  attempts: AttemptSummary[];
  now: Date;
  contentCompleted?: boolean;
  suspended?: boolean;
}): StartCheck {
  const { round, attempts, now } = input;

  if (input.suspended) return { ok: false, code: "SUSPENDED", message: "บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ" };
  if (round.status !== "PUBLISHED") return { ok: false, code: "NOT_PUBLISHED", message: "รอบสอบนี้ยังไม่เปิดให้บริการ" };
  if (now < round.opensAt) return { ok: false, code: "NOT_OPEN_YET", message: "ยังไม่ถึงเวลาเปิดสอบ", retryAt: round.opensAt };

  if (attempts.some((a) => a.passed)) {
    return { ok: false, code: "ALREADY_PASSED", message: "คุณสอบผ่านรอบนี้แล้ว พิมพ์ใบประกาศได้ที่หน้าประวัติการสอบ" };
  }

  // มีการสอบค้างอยู่และยังไม่หมดเวลา → ให้ทำต่อ
  const active = attempts.find(
    (a) => a.status === "IN_PROGRESS" && (a.expiresAt === null || a.expiresAt > now),
  );
  if (active) return { ok: true, resumeAttempt: true };

  if (now > round.closesAt) return { ok: false, code: "CLOSED", message: "รอบสอบนี้ปิดรับแล้ว" };

  const finished = attempts.filter((a) => a.status !== "IN_PROGRESS" || (a.expiresAt && a.expiresAt <= now));
  if (round.maxAttempts !== null && finished.length >= round.maxAttempts) {
    return { ok: false, code: "MAX_ATTEMPTS", message: `สอบครบ ${round.maxAttempts} ครั้งแล้ว` };
  }

  if (round.cooldownMinutes > 0 && finished.length > 0) {
    const last = finished
      .map((a) => a.submittedAt ?? a.expiresAt ?? a.startedAt)
      .sort((a, b) => b.getTime() - a.getTime())[0]!;
    const retryAt = new Date(last.getTime() + round.cooldownMinutes * 60_000);
    if (retryAt > now) {
      return { ok: false, code: "COOLDOWN", message: "สอบใหม่ได้หลังเวลาที่กำหนด", retryAt };
    }
  }

  if (round.requireContent && !input.contentCompleted) {
    return { ok: false, code: "CONTENT_REQUIRED", message: "กรุณาศึกษาเนื้อหาให้ครบก่อนเริ่มทำข้อสอบ" };
  }

  return { ok: true };
}

/** เวลาหมดเขตของ attempt: ไม่เกินเวลาปิดรอบ (ไม่จำกัดเวลา = ส่งได้ถึงเวลาปิดรอบ) */
export function computeExpiresAt(startedAt: Date, timeLimitMinutes: number | null, closesAt: Date): Date {
  if (timeLimitMinutes === null) return closesAt;
  const byLimit = new Date(startedAt.getTime() + timeLimitMinutes * 60_000);
  return byLimit < closesAt ? byLimit : closesAt;
}
