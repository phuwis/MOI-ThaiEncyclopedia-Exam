"use client";

import { useActionState, useState } from "react";
import { Check, Copy, Loader2, Upload } from "lucide-react";
import { Alert, Button, Input } from "@exam/ui";
import { uploadMediaAction } from "@/lib/actions/dashboard/media";

export function MediaUpload() {
  const [state, action, pending] = useActionState(uploadMediaAction, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Input type="file" name="files" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple className="max-w-sm py-1.5" />
      <Button disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <Upload />} อัปโหลด</Button>
      {state?.error && <Alert variant="destructive" className="w-auto py-2">{state.error}</Alert>}
      {state?.ok && <Alert variant="success" className="w-auto py-2">อัปโหลด {state.ok} ไฟล์แล้ว</Alert>}
    </form>
  );
}

export function CopyUrl({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check /> : <Copy />} {done ? "คัดลอกแล้ว" : "คัดลอก URL"}
    </Button>
  );
}
