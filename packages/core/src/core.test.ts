import { describe, expect, it } from "vitest";
import {
  analyzeItems,
  checkCanStart,
  computeExpiresAt,
  formatCertificateNumber,
  gradeAttempt,
  isValidCitizenId,
  maskCitizenId,
  maskName,
  parseBlocks,
  parseQuestionRows,
  parseYoutubeId,
  pickQuestions,
  seededRandom,
  type QuestionSnapshot,
} from "./index";
import { hashCitizenId } from "./server";

describe("citizen id", () => {
  it("validates checksum", () => {
    expect(isValidCitizenId("1101700230708")).toBe(true);
    expect(isValidCitizenId("1-1017-00230-70-8")).toBe(true);
    expect(isValidCitizenId("1101700230705")).toBe(false);
    expect(isValidCitizenId("123")).toBe(false);
  });
  it("hashes deterministically and masks", () => {
    const pepper = "x".repeat(32);
    expect(hashCitizenId("1-1017-00230-70-8", pepper)).toBe(hashCitizenId("1101700230708", pepper));
    expect(maskCitizenId("0708")).toBe("x-xxxx-xxxx0-70-8");
  });
});

describe("pickQuestions", () => {
  const pool = Array.from({ length: 40 }, (_, i) => ({ id: `q${i}`, category: i < 30 ? "A" : "B" }));
  it("picks n unique questions with stratification", () => {
    const picked = pickQuestions(pool, 20, seededRandom(1));
    expect(picked).toHaveLength(20);
    expect(new Set(picked.map((q) => q.id)).size).toBe(20);
    expect(picked.filter((q) => q.category === "B").length).toBeGreaterThanOrEqual(5);
  });
  it("returns whole pool when n exceeds", () => {
    expect(pickQuestions(pool.slice(0, 3), 10)).toHaveLength(3);
  });
});

describe("grading", () => {
  const snap = (id: string): QuestionSnapshot => ({
    questionId: id, code: id, version: 1, text: "", imageUrl: null, explanation: null, category: null,
    choices: [{ id: `${id}a`, text: "a", isCorrect: true }, { id: `${id}b`, text: "b", isCorrect: false }],
  });
  it("scores from snapshot", () => {
    const r = gradeAttempt(
      [
        { order: 1, snapshot: snap("1"), selectedChoiceId: "1a" },
        { order: 2, snapshot: snap("2"), selectedChoiceId: "2b" },
        { order: 3, snapshot: snap("3"), selectedChoiceId: null },
      ],
      60,
    );
    expect(r).toMatchObject({ score: 1, total: 3, percent: 33.33, passed: false });
  });
  it("passes at exactly threshold", () => {
    const r = gradeAttempt(
      Array.from({ length: 5 }, (_, i) => ({ order: i, snapshot: snap(`${i}`), selectedChoiceId: i < 3 ? `${i}a` : null })),
      60,
    );
    expect(r.passed).toBe(true);
  });
});

describe("checkCanStart", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  const round = {
    status: "PUBLISHED" as const,
    opensAt: new Date("2026-01-01"),
    closesAt: new Date("2026-12-31"),
    maxAttempts: 3,
    cooldownMinutes: 60,
    requireContent: false,
  };
  it("allows first attempt", () => {
    expect(checkCanStart({ round, attempts: [], now }).ok).toBe(true);
  });
  it("blocks after passing", () => {
    const r = checkCanStart({
      round, now,
      attempts: [{ status: "SUBMITTED", passed: true, startedAt: now, submittedAt: now, expiresAt: null }],
    });
    expect(r).toMatchObject({ ok: false, code: "ALREADY_PASSED" });
  });
  it("enforces cooldown", () => {
    const r = checkCanStart({
      round, now,
      attempts: [{ status: "SUBMITTED", passed: false, startedAt: now, submittedAt: new Date(now.getTime() - 10 * 60_000), expiresAt: null }],
    });
    expect(r).toMatchObject({ ok: false, code: "COOLDOWN" });
  });
  it("resumes in-progress attempt", () => {
    const r = checkCanStart({
      round, now,
      attempts: [{ status: "IN_PROGRESS", passed: null, startedAt: now, submittedAt: null, expiresAt: new Date(now.getTime() + 60_000) }],
    });
    expect(r).toEqual({ ok: true, resumeAttempt: true });
  });
  it("caps expiry at round close", () => {
    const close = new Date(now.getTime() + 5 * 60_000);
    expect(computeExpiresAt(now, 30, close)).toEqual(close);
  });
});

describe("excel import", () => {
  it("parses rows and reports errors with excel row numbers", () => {
    const { questions, errors } = parseQuestionRows([
      ["รหัสข้อ", "คำถาม", "ตัวเลือก ก", "ตัวเลือก ข", "ตัวเลือก ค", "คำตอบที่ถูก", "หมวด"],
      ["Q1", "1+1=?", "2", "3", "4", "ก", "คณิต"],
      ["Q2", "ข้อผิด", "a", "b", "", "ค", ""],
      ["", "", "", "", "", "", ""],
      ["Q1", "ซ้ำ", "a", "b", "", "ข", ""],
    ]);
    expect(questions).toHaveLength(1);
    expect(questions[0]).toMatchObject({ code: "Q1", correctIndex: 0, choices: ["2", "3", "4"], category: "คณิต" });
    expect(errors.map((e) => e.row)).toEqual([3, 5]);
  });
  it("reports missing columns", () => {
    expect(parseQuestionRows([["คำถาม"]]).errors[0]!.message).toContain("รหัสข้อ");
  });
});

describe("content", () => {
  it("parses youtube ids", () => {
    expect(parseYoutubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toBe("dQw4w9WgXcQ");
    expect(parseYoutubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYoutubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYoutubeId("not a video")).toBeNull();
  });
  it("drops invalid blocks", () => {
    expect(parseBlocks([{ id: "1", type: "richText", body: "x" }, { type: "nope" }])).toHaveLength(1);
  });
});

describe("certificate + analysis", () => {
  it("formats number and masks name", () => {
    expect(formatCertificateNumber(2569, 42)).toBe("ENC2569-000042");
    expect(maskName("สมชาย", "ใจดี")).toBe("สมชาย ใ***");
  });
  it("computes item difficulty", () => {
    const scores = new Map(Array.from({ length: 10 }, (_, i) => [`a${i}`, i]));
    const stats = analyzeItems(
      [...scores.keys()].map((a, i) => ({ attemptId: a, questionId: "q", selectedChoiceId: "c", isCorrect: i >= 5, timeSpentMs: 1000 })),
      scores,
    );
    expect(stats[0]).toMatchObject({ difficulty: 0.5, discrimination: 1 });
  });
});
