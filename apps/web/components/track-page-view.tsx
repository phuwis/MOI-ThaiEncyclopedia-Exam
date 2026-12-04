"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function sendEvent(body: Record<string, unknown>) {
  const json = JSON.stringify(body);
  if (navigator.sendBeacon) {
    navigator.sendBeacon("/api/events", new Blob([json], { type: "application/json" }));
  } else {
    void fetch("/api/events", { method: "POST", body: json, headers: { "content-type": "application/json" }, keepalive: true });
  }
}

/** บันทึก page view ทุกครั้งที่เปลี่ยนหน้า */
export function TrackPageView({ type = "PAGE_VIEW", roundId, pageId }: { type?: "PAGE_VIEW" | "CONTENT_VIEW"; roundId?: string | null; pageId?: string }) {
  const pathname = usePathname();
  useEffect(() => {
    sendEvent({
      type,
      path: pathname,
      roundId: roundId ?? null,
      meta: { ...(pageId ? { pageId } : {}), referrer: document.referrer ? new URL(document.referrer).hostname : undefined },
    });
  }, [pathname, type, roundId, pageId]);
  return null;
}
