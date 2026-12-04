import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-bold text-primary">404</p>
        <p className="mt-2 text-muted-foreground">ไม่พบหน้าที่ต้องการ</p>
        <Link href="/" className="mt-6 inline-block text-primary underline">กลับหน้าแรก</Link>
      </div>
    </div>
  );
}
