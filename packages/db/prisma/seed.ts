/**
 * ข้อมูลตั้งต้นสำหรับพัฒนา: ผู้ดูแล 1 คน, รอบสอบปี 2569, ข้อสอบตัวอย่าง 30 ข้อ, หน้าเนื้อหา 1 หน้า
 * รันซ้ำได้ (upsert)
 */
import bcrypt from "bcryptjs";
import { certificateTemplateSchema, type ContentBlock } from "@exam/core";
import { prisma } from "../src/index";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@moi.go.th";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";
  await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: { email, name: "ผู้ดูแลระบบ", role: "SUPER_ADMIN", passwordHash: await bcrypt.hash(password, 12) },
  });

  const now = new Date();
  const round = await prisma.examRound.upsert({
    where: { slug: "2569" },
    update: {},
    create: {
      year: 2569,
      slug: "2569",
      title: "สารานุกรมไทย ประจำปี 2569",
      description: "ทดสอบความรู้จากหนังสือสารานุกรมไทย ประจำปี 2569",
      status: "PUBLISHED",
      opensAt: new Date(now.getTime() - 30 * 86_400_000),
      closesAt: new Date(now.getTime() + 365 * 86_400_000),
      questionCount: 10,
      passPercent: 60,
      timeLimitMinutes: 30,
      maxAttempts: null,
      cooldownMinutes: 0,
      certificate: certificateTemplateSchema.parse({
        signers: [{ name: "ชื่อ-นามสกุลผู้ลงนาม", title: "ผู้อำนวยการสถาบันดำรงราชานุภาพ", signatureUrl: null }],
      }),
    },
  });

  // ข้อสอบตัวอย่าง (ข้อมูลทดสอบเท่านั้น)
  const categories = ["บทที่ 1", "บทที่ 2", "บทที่ 3"];
  for (let i = 1; i <= 30; i++) {
    const code = `S${String(i).padStart(3, "0")}`;
    const exists = await prisma.question.findUnique({ where: { roundId_code: { roundId: round.id, code } } });
    if (exists) continue;
    const correct = (i - 1) % 4;
    await prisma.question.create({
      data: {
        roundId: round.id,
        code,
        text: `(ตัวอย่าง) คำถามข้อที่ ${i}: ตัวเลือกใดถูกต้อง`,
        category: categories[(i - 1) % 3]!,
        explanation: `เฉลยคือตัวเลือกที่ ${correct + 1}`,
        choices: {
          create: Array.from({ length: 4 }, (_, j) => ({
            order: j,
            text: j === correct ? `คำตอบที่ถูก (${j + 1})` : `ตัวลวง ${j + 1}`,
            isCorrect: j === correct,
          })),
        },
      },
    });
  }

  const blocks: ContentBlock[] = [
    { id: "b1", type: "hero", eyebrow: "บทที่ 1", title: "ทำความรู้จักสารานุกรมไทย", subtitle: "ศึกษาเนื้อหาก่อนทำข้อสอบ", imageUrl: null },
    {
      id: "b2",
      type: "richText",
      heading: "เกี่ยวกับเนื้อหานี้",
      body: "หน้านี้เป็น**ตัวอย่าง** ผู้ดูแลแก้ไขได้ทั้งหมดจากหลังบ้าน\n\n- เพิ่มข้อความ\n- เพิ่มวิดีโอ YouTube\n- เพิ่มรูปภาพและการ์ด",
    },
    { id: "b3", type: "youtube", title: "วิดีโอประกอบ", video: "", caption: "ใส่ลิงก์ YouTube จากหลังบ้าน", required: false },
    { id: "b4", type: "callout", tone: "tip", title: "เคล็ดลับ", body: "อ่านให้ครบทุกบทก่อนเริ่มทำข้อสอบ" },
    { id: "b5", type: "cta", title: "พร้อมทดสอบความรู้แล้วหรือยัง?", body: "สอบผ่านรับเกียรติบัตรทันที", buttonLabel: "เริ่มทำข้อสอบ", href: "/exam" },
  ];
  await prisma.contentPage.upsert({
    where: { slug: "intro" },
    update: {},
    create: {
      roundId: round.id,
      slug: "intro",
      title: "ทำความรู้จักสารานุกรมไทย",
      summary: "ภาพรวมเนื้อหาที่ใช้ออกข้อสอบ",
      status: "PUBLISHED",
      draftBlocks: blocks,
      publishedBlocks: blocks,
      publishedAt: now,
    },
  });

  console.log(`✔ seed เสร็จ — admin: ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
