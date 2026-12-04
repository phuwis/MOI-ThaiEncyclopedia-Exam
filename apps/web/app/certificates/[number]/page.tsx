import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { parseCertificateTemplate } from "@exam/core";
import { prisma } from "@exam/db";
import { buttonVariants } from "@exam/ui";
import { CertificateView } from "@/components/certificate/certificate-view";
import { PrintButton } from "@/components/certificate/print-button";
import { env } from "@/lib/env";
import { requireExaminee } from "@/lib/session";

export const metadata: Metadata = { title: "เกียรติบัตร" };
export const dynamic = "force-dynamic";

export default async function CertificatePage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const examinee = await requireExaminee({ callbackUrl: `/certificates/${number}` });
  const cert = await prisma.certificate.findFirst({
    where: { number: decodeURIComponent(number), examineeId: examinee.id },
    include: { round: true, attempt: true },
  });
  if (!cert) notFound();

  async function markPrinted() {
    "use server";
    await prisma.certificate.update({
      where: { id: cert!.id },
      data: { printCount: { increment: 1 }, lastPrintedAt: new Date() },
    });
    await prisma.event.create({ data: { type: "CERT_PRINT", examineeId: cert!.examineeId, roundId: cert!.roundId } });
  }

  return (
    <div className="min-h-dvh bg-muted/60 print:bg-white">
      <style>{`@page { size: A4 landscape; margin: 0 } @media print { .no-print { display: none !important } body { -webkit-print-color-adjust: exact; print-color-adjust: exact } }`}</style>
      <div className="no-print mx-auto flex max-w-[297mm] flex-wrap items-center justify-between gap-3 px-4 py-5">
        <Link href="/history" className={buttonVariants({ variant: "ghost" })}>
          <ArrowLeft /> ประวัติการสอบ
        </Link>
        {cert.revokedAt ? (
          <p className="font-semibold text-red-600">เกียรติบัตรนี้ถูกเพิกถอนแล้ว</p>
        ) : (
          <PrintButton onPrint={markPrinted} />
        )}
      </div>
      {!cert.revokedAt && (
        <div className="overflow-x-auto pb-10 print:overflow-visible print:pb-0">
          <div className="mx-auto w-fit shadow-xl print:shadow-none">
            <CertificateView
              template={parseCertificateTemplate(cert.round.certificate)}
              displayName={cert.displayName}
              roundTitle={cert.round.title}
              number={cert.number}
              issuedAt={cert.issuedAt}
              verifyUrl={`${env.appUrl}/verify/${cert.verifyCode}`}
              score={cert.attempt.score !== null ? `${cert.attempt.score}/${cert.attempt.total}` : undefined}
            />
          </div>
        </div>
      )}
    </div>
  );
}
