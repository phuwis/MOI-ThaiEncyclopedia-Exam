import Link from "next/link";
import { BookOpenText, LogIn, LogOut, UserRound } from "lucide-react";
import { auth } from "@/auth";
import { logout } from "@/lib/actions/auth";
import { BookshelfStrip } from "./bookshelf-strip";
import { PublicNav } from "./public-nav";
import { ThemeToggle } from "./theme-toggle";

/** Header หน้าผู้สอบ — สไตล์เดียวกับเว็บห้องสมุด: โปร่งแสง + ลายชั้นหนังสือจางๆ เต็มความกว้าง */
export async function SiteHeader() {
  const session = await auth();
  const user = session?.user?.kind === "examinee" ? session.user : null;

  return (
    <header className="sticky top-0 z-50 w-full overflow-hidden border-b border-slate-200/80 bg-background/80 backdrop-blur-md dark:border-slate-800/80">
      {/* ชั้นหนังสือเต็มความกว้าง header (จางมาก) */}
      <BookshelfStrip className="pointer-events-none absolute inset-0 size-full opacity-[0.1] dark:opacity-[0.16]" />

      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 md:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-purple-700 to-purple-900 text-amber-200 shadow-sm ring-1 ring-purple-900/20">
            <BookOpenText className="size-5" />
          </span>
          <span className="hidden min-w-0 leading-tight sm:block">
            <span className="block truncate text-sm font-bold text-foreground">ทดสอบความรู้สารานุกรมไทย</span>
            <span className="block truncate text-[11px] text-muted-foreground">กระทรวงมหาดไทย</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          <PublicNav />
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
          <ThemeToggle />
          {user ? (
            <form action={logout} className="flex items-center">
              <span className="hidden max-w-44 items-center gap-1.5 truncate px-2 text-xs font-medium text-foreground/80 2xl:flex">
                <UserRound className="size-4 shrink-0" /> <span className="truncate">{user.name}</span>
              </span>
              <button
                aria-label="ออกจากระบบ"
                title={`ออกจากระบบ (${user.name})`}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:bg-primary/10 hover:text-foreground"
              >
                <LogOut className="size-4" />
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              aria-label="เข้าสู่ระบบ"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-400 px-2.5 text-xs font-semibold text-purple-950 shadow-sm transition-colors hover:bg-amber-300 sm:px-3"
            >
              <LogIn className="size-4" />
              <span className="hidden md:inline">เข้าสู่ระบบ</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
