"use client";

import { useActionState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { Alert, Button, Field, Input } from "@exam/ui";
import { adminLoginAction } from "@/lib/actions/dashboard/login";

export function AdminLoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(adminLoginAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {state?.error && <Alert variant="destructive">{state.error}</Alert>}
      <Field label="อีเมล" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="username" defaultValue={state?.email} required />
      </Field>
      <Field label="รหัสผ่าน" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button className="w-full" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <LogIn />} เข้าสู่ระบบ
      </Button>
    </form>
  );
}
