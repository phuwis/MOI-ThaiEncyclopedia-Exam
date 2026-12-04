import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-muted/40">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-muted-foreground sm:grid-cols-3">
        <div>
          <p className="font-semibold text-foreground">สถาบันดำรงราชานุภาพ</p>
          <p>สำนักงานปลัดกระทรวงมหาดไทย</p>
        </div>
        <div className="flex flex-col gap-1">
          <Link href="/learn" className="hover:text-foreground">ศึกษาเนื้อหา</Link>
          <Link href="/verify" className="hover:text-foreground">ตรวจสอบเกียรติบัตร</Link>
          <Link href="/privacy" className="hover:text-foreground">ประกาศความเป็นส่วนตัว</Link>
        </div>
        <p className="sm:text-right">© {new Date().getFullYear() + 543} กระทรวงมหาดไทย</p>
      </div>
    </footer>
  );
}
