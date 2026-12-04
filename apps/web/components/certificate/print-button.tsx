"use client";

import { Printer } from "lucide-react";
import { Button } from "@exam/ui";

export function PrintButton({ onPrint }: { onPrint: () => Promise<void> }) {
  return (
    <Button
      size="lg"
      onClick={async () => {
        await onPrint().catch(() => {});
        window.print();
      }}
    >
      <Printer /> พิมพ์ / บันทึกเป็น PDF
    </Button>
  );
}
