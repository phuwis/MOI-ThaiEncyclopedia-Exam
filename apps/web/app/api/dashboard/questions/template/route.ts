import { IMPORT_COLUMNS } from "@exam/core";
import { auth } from "@/auth";
import { buildQuestionWorkbook } from "@/lib/excel";

export async function GET() {
  const session = await auth();
  if (session?.user?.kind !== "admin") return new Response("Unauthorized", { status: 401 });
  const example = Object.fromEntries(IMPORT_COLUMNS.map((c) => [c.key, c.example])) as Record<(typeof IMPORT_COLUMNS)[number]["key"], string>;
  const buf = await buildQuestionWorkbook([example]);
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="question-template.xlsx"`,
    },
  });
}
