"use client";

import { useEffect, useId, useRef } from "react";
import { sendEvent } from "../track-page-view";

type YTPlayer = { getCurrentTime(): number; getDuration(): number; destroy(): void };
declare global {
  interface Window {
    YT?: { Player: new (el: string | HTMLElement, opts: Record<string, unknown>) => YTPlayer; PlayerState: { PLAYING: number } };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;
function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  apiPromise ??= new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(s);
  });
  return apiPromise;
}

const MILESTONES = [25, 50, 75, 90, 100];

/**
 * วิดีโอ YouTube พร้อมเก็บสถิติการดู (ถึง 25/50/75/90/100%)
 * ใช้ youtube-nocookie เพื่อลดการติดตามจาก YouTube
 */
export function YoutubePlayer({
  videoId,
  title,
  blockId,
  pageId,
  roundId,
}: {
  videoId: string;
  title: string;
  blockId: string;
  pageId: string;
  roundId: string | null;
}) {
  const reactId = useId().replace(/:/g, "");
  const reached = useRef(new Set<number>());

  useEffect(() => {
    let player: YTPlayer | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    const report = () => {
      if (!player) return;
      const d = player.getDuration();
      if (!d) return;
      const pct = Math.min(100, (player.getCurrentTime() / d) * 100);
      for (const m of MILESTONES) {
        if (pct >= m - 0.5 && !reached.current.has(m)) {
          reached.current.add(m);
          sendEvent({ type: "VIDEO_PROGRESS", roundId, path: location.pathname, meta: { videoId, blockId, pageId, percent: m } });
        }
      }
    };

    void loadApi().then(() => {
      if (cancelled || !window.YT) return;
      player = new window.YT.Player(`yt-${reactId}`, {
        videoId,
        host: "https://www.youtube-nocookie.com",
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onStateChange: (e: { data: number }) => {
            if (e.data === window.YT!.PlayerState.PLAYING) {
              timer ??= setInterval(report, 3000);
            } else {
              report();
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      player?.destroy();
    };
  }, [videoId, blockId, pageId, roundId, reactId]);

  return (
    <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
      <div id={`yt-${reactId}`} title={title} className="size-full" />
    </div>
  );
}
