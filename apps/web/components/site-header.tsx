import Link from "next/link";
import { BookOpenText, LogIn, LogOut, Menu, UserRound } from "lucide-react";
import { Button, buttonVariants, cn } from "@exam/ui";
import { auth } from "@/auth";
import { logout } from "@/lib/actions/auth";

const NAV = [
  { href: "/", label: "หน้าแรก" },
  { href: "/learn", label: "ศึกษาเนื้อหา" },
  { href: "/exam", label: "ทำข้อสอบ" },
  { href: "/history", label: "ประวัติการสอบ" },
  { href: "/verify", label: "ตรวจสอบเกียรติบัตร" },
];

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user?.kind === "examinee" ? session.user : null;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-brand-dark text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-9 place-items-center rounded-lg bg-accent text-brand-dark">
            <BookOpenText className="size-5" />
          </span>
          <span className="leading-tight">
            ทดสอบความรู้สารานุกรมไทย
            <span className="block text-[11px] font-normal text-white/60">กระทรวงมหาดไทย</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="rounded-md px-3 py-2 text-sm text-white/80 hover:bg-white/10 hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden items-center gap-1.5 text-sm text-white/80 sm:flex">
                <UserRound className="size-4" /> {user.name}
              </span>
              <form action={logout}>
                <Button variant="ghost" size="sm" className="text-white hover:bg-white/10">
                  <LogOut /> <span className="hidden sm:inline">ออกจากระบบ</span>
                </Button>
              </form>
            </>
          ) : (
            <Link href="/login" className={cn(buttonVariants({ size: "sm" }), "bg-accent text-brand-dark hover:bg-accent/90")}>
              <LogIn /> เข้าสู่ระบบ
            </Link>
          )}

          <details className="relative lg:hidden">
            <summary className="list-none rounded-md p-2 hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="เมนู">
              <Menu className="size-5" />
            </summary>
            <nav className="absolute right-0 mt-2 w-56 rounded-xl border bg-background p-2 text-foreground shadow-lg">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
