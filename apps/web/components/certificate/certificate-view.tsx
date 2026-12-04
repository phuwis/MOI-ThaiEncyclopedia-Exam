import "@fontsource/sarabun/400.css";
import "@fontsource/sarabun/600.css";
import "@fontsource/sarabun/700.css";
import QRCode from "qrcode";
import { fillTemplate, formatThaiDate, type CertificateTemplate } from "@exam/core";

/**
 * เกียรติบัตร A4 แนวนอน (297×210mm) — ใช้ทั้งหน้าพิมพ์และหน้าตัวอย่างใน dashboard
 * พิมพ์ผ่านเบราว์เซอร์ (Save as PDF ได้) ฟอนต์ไทยแสดงถูกต้องแน่นอน
 */
export async function CertificateView({
  template,
  displayName,
  roundTitle,
  number,
  issuedAt,
  verifyUrl,
  score,
}: {
  template: CertificateTemplate;
  displayName: string;
  roundTitle: string;
  number: string;
  issuedAt: Date;
  verifyUrl: string;
  score?: string;
}) {
  const qr = await QRCode.toString(verifyUrl, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  const body = fillTemplate(template.body, { round: roundTitle, score: score ?? "" });
  const accent = template.accentColor;

  return (
    <div
      className="certificate relative mx-auto overflow-hidden bg-white text-[#1c1626]"
      style={{ width: "297mm", height: "210mm", fontFamily: "var(--font-cert)" }}
    >
      {template.backgroundUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={template.backgroundUrl} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <div className="absolute inset-[8mm] rounded-sm border-[3px]" style={{ borderColor: accent }} />
          <div className="absolute inset-[11mm] rounded-sm border" style={{ borderColor: `${accent}66` }} />
        </>
      )}

      <div className="relative flex h-full flex-col items-center px-[28mm] pt-[18mm] pb-[16mm] text-center">
        {template.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={template.logoUrl} alt="" className="h-[24mm] w-auto object-contain" />
        )}
        <p className="mt-2 text-[15pt] font-semibold">{template.issuer}</p>
        <h1 className="mt-3 text-[40pt] font-bold leading-none" style={{ color: accent }}>
          {template.heading}
        </h1>
        <p className="mt-5 text-[16pt]">{template.preamble}</p>
        <p className="mt-3 border-b-2 px-10 pb-1 text-[30pt] font-bold" style={{ borderColor: `${accent}55` }}>
          {displayName}
        </p>
        <p className="mt-4 whitespace-pre-line text-[16pt] leading-relaxed">{body}</p>
        {template.showScore && score && <p className="mt-1 text-[13pt]">คะแนน {score}</p>}
        <p className="mt-3 text-[14pt]">ให้ไว้ ณ วันที่ {formatThaiDate(issuedAt)}</p>

        <div className="mt-auto flex w-full items-end justify-between gap-6">
          <div className="flex w-[34mm] flex-col items-center gap-1 text-[8pt] text-[#6b6478]">
            <div className="size-[24mm]" dangerouslySetInnerHTML={{ __html: qr }} />
            <span>ตรวจสอบเกียรติบัตร</span>
          </div>
          <div className="flex flex-1 justify-center gap-10">
            {template.signers.map((s, i) => (
              <div key={i} className="flex min-w-[60mm] flex-col items-center">
                <div className="flex h-[16mm] items-end">
                  {s.signatureUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.signatureUrl} alt="" className="max-h-[16mm] w-auto" />
                  )}
                </div>
                <div className="mt-1 w-full border-t border-[#1c1626]/40 pt-1 text-[13pt]">({s.name})</div>
                <div className="text-[12pt]">{s.title}</div>
              </div>
            ))}
          </div>
          <div className="w-[34mm] text-right text-[8pt] text-[#6b6478]">เลขที่ {number}</div>
        </div>
      </div>
    </div>
  );
}
