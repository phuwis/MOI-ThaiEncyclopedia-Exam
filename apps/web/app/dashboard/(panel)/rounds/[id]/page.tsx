import Link from "next/link";
import { notFound } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { parseCertificateTemplate } from "@exam/core";
import { prisma } from "@exam/db";
import { buttonVariants, Card, CardContent, CardHeader, CardTitle } from "@exam/ui";
import { CertificateView } from "@/components/certificate/certificate-view";
import { PageHeader } from "@/components/dashboard/page-header";
import { RoundForm } from "@/components/dashboard/round-form";
import { toLocalInput } from "@/lib/datetime";
import { env } from "@/lib/env";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function EditRoundPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manageExams");
  const round = await prisma.examRound.findUnique({ where: { id: (await params).id } });
  if (!round) notFound();
  const certificate = parseCertificateTemplate(round.certificate);

  return (
    <>
      <PageHeader
        title={round.title}
        actions={<Link href={`/dashboard/questions?round=${round.id}`} className={buttonVariants({ variant: "outline" })}><FileQuestion /> ข้อสอบของรอบนี้</Link>}
      />
      <div className="grid gap-6 2xl:grid-cols-[1fr_minmax(0,560px)]">
        <RoundForm
          values={{
            id: round.id,
            year: round.year,
            slug: round.slug,
            title: round.title,
            description: round.description ?? "",
            status: round.status,
            opensAt: toLocalInput(round.opensAt),
            closesAt: toLocalInput(round.closesAt),
            questionCount: round.questionCount,
            passPercent: round.passPercent,
            timeLimitMinutes: round.timeLimitMinutes,
            maxAttempts: round.maxAttempts,
            cooldownMinutes: round.cooldownMinutes,
            shuffleChoices: round.shuffleChoices,
            showAnswers: round.showAnswers,
            requireContent: round.requireContent,
            certificate,
          }}
        />
        <Card className="h-fit 2xl:sticky 2xl:top-8">
          <CardHeader><CardTitle>ตัวอย่างเกียรติบัตร</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded border" style={{ aspectRatio: "297 / 210" }}>
              <div className="origin-top-left" style={{ transform: "scale(0.45)", width: "297mm" }}>
                <CertificateView
                  template={certificate}
                  displayName="นายตัวอย่าง ทดสอบระบบ"
                  roundTitle={round.title}
                  number={`ENC${round.year}-000000`}
                  issuedAt={new Date()}
                  verifyUrl={`${env.appUrl}/verify`}
                  score="18/20"
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">กดบันทึกแล้วรีเฟรชเพื่อดูตัวอย่างล่าสุด</p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
