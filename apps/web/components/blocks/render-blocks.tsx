import Link from "next/link";
import { ArrowRight, Info, Lightbulb, TriangleAlert, VideoOff } from "lucide-react";
import { parseYoutubeId, type ContentBlock } from "@exam/core";
import { buttonVariants, cn } from "@exam/ui";
import { Markdown } from "../markdown";
import { Parallax, Reveal } from "../parallax";
import { YoutubePlayer } from "./youtube-player";

const calloutStyle = {
  info: {
    icon: Info,
    cls: "border-sky-200 bg-sky-50 text-sky-950 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-100",
  },
  tip: {
    icon: Lightbulb,
    cls: "border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100",
  },
  warning: {
    icon: TriangleAlert,
    cls: "border-red-200 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100",
  },
} as const;

/** แสดงบล็อกเนื้อหา — ใช้ทั้งหน้าเว็บจริงและหน้าตัวอย่างใน dashboard */
export function RenderBlocks({
  blocks,
  pageId,
  roundId,
  preview = false,
}: {
  blocks: ContentBlock[];
  pageId: string;
  roundId: string | null;
  preview?: boolean;
}) {
  return (
    <div className="space-y-10">
      {blocks.map((b) => {
        const node = (() => {
          switch (b.type) {
            case "hero":
              return (
                <section key={b.id} className="relative isolate overflow-hidden rounded-2xl bg-brand-dark px-6 py-14 text-white sm:px-10">
                  {/* ฉากหลังเลื่อนช้ากว่าเนื้อหา (parallax) — ภาพขยาย 125% กันขอบโผล่ตอนเลื่อน */}
                  {b.imageUrl ? (
                    <Parallax
                      speed={0.2}
                      max={60}
                      className="absolute inset-0 -z-10"
                      innerClassName="size-full scale-125 will-change-transform"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={b.imageUrl} alt="" className="size-full object-cover opacity-30" />
                    </Parallax>
                  ) : (
                    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
                      <Parallax speed={0.25} max={70} className="absolute -right-16 -top-24 size-72">
                        <div className="size-full rounded-full bg-purple-500/40 blur-[70px]" />
                      </Parallax>
                      <Parallax speed={0.1} max={50} className="absolute -bottom-28 right-1/3 size-64">
                        <div className="size-full rounded-full bg-amber-400/20 blur-[70px]" />
                      </Parallax>
                    </div>
                  )}
                  {b.eyebrow && <p className="text-sm font-medium tracking-wide text-accent">{b.eyebrow}</p>}
                  <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{b.title}</h1>
                  {b.subtitle && <p className="mt-3 max-w-2xl text-white/80">{b.subtitle}</p>}
                </section>
              );
            case "richText":
              return (
                <section key={b.id} className="mx-auto max-w-3xl">
                  {b.heading && <h2 className="mb-2 text-2xl font-semibold">{b.heading}</h2>}
                  <Markdown source={b.body} />
                </section>
              );
            case "youtube": {
              const vid = parseYoutubeId(b.video);
              return (
                <section key={b.id} className="mx-auto max-w-4xl">
                  {b.title && <h2 className="mb-3 text-xl font-semibold">{b.title}</h2>}
                  {vid ? (
                    preview ? (
                      <iframe
                        className="aspect-video w-full rounded-xl"
                        src={`https://www.youtube-nocookie.com/embed/${vid}`}
                        title={b.title || "วิดีโอ"}
                        allowFullScreen
                      />
                    ) : (
                      <YoutubePlayer videoId={vid} title={b.title} blockId={b.id} pageId={pageId} roundId={roundId} />
                    )
                  ) : (
                    <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl bg-muted text-muted-foreground">
                      <VideoOff className="size-8" />
                      <span className="text-sm">ยังไม่ได้ใส่วิดีโอ</span>
                    </div>
                  )}
                  {b.caption && <p className="mt-2 text-sm text-muted-foreground">{b.caption}</p>}
                  {b.required && <p className="mt-1 text-xs font-medium text-primary">* ต้องดูวิดีโอนี้ให้จบก่อนทำข้อสอบ</p>}
                </section>
              );
            }
            case "image":
              return b.url ? (
                <figure key={b.id} className="mx-auto max-w-4xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.url} alt={b.alt} className="w-full rounded-xl" loading="lazy" />
                  {b.caption && <figcaption className="mt-2 text-center text-sm text-muted-foreground">{b.caption}</figcaption>}
                </figure>
              ) : null;
            case "callout": {
              const s = calloutStyle[b.tone];
              const Icon = s.icon;
              return (
                <aside key={b.id} className={cn("mx-auto flex max-w-3xl gap-3 rounded-xl border p-4", s.cls)}>
                  <Icon className="mt-0.5 size-5 shrink-0" />
                  <div>
                    {b.title && <p className="font-semibold">{b.title}</p>}
                    <Markdown source={b.body} className="[&_p]:my-1" />
                  </div>
                </aside>
              );
            }
            case "cards":
              return (
                <section key={b.id} className="mx-auto max-w-5xl">
                  {b.heading && <h2 className="mb-4 text-2xl font-semibold">{b.heading}</h2>}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {b.items.map((it, i) => (
                      <div key={i} className="rounded-xl border bg-card p-5 shadow-sm">
                        <p className="font-semibold">{it.title}</p>
                        {it.body && <p className="mt-1 text-sm text-muted-foreground">{it.body}</p>}
                      </div>
                    ))}
                  </div>
                </section>
              );
            case "quote":
              return (
                <blockquote key={b.id} className="mx-auto max-w-3xl border-l-4 border-accent pl-5 text-lg italic">
                  “{b.text}”{b.cite && <footer className="mt-2 text-sm not-italic text-muted-foreground">— {b.cite}</footer>}
                </blockquote>
              );
            case "cta":
              return (
                <section key={b.id} className="mx-auto max-w-4xl rounded-2xl bg-secondary px-6 py-10 text-center">
                  <h2 className="text-2xl font-semibold text-secondary-foreground">{b.title}</h2>
                  {b.body && <p className="mt-2 text-muted-foreground">{b.body}</p>}
                  <Link href={b.href} className={cn(buttonVariants({ size: "lg" }), "mt-5")}>
                    {b.buttonLabel} <ArrowRight />
                  </Link>
                </section>
              );
          }
        })();
        // บล็อกค่อยๆ ปรากฏเมื่อเลื่อนมาถึง (ยกเว้น hero ที่อยู่บนสุด และหน้าตัวอย่างในหลังบ้าน)
        return preview || b.type === "hero" || !node ? node : <Reveal key={b.id}>{node}</Reveal>;
      })}
    </div>
  );
}
