"use client";

import { useActionState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { Alert, Button, Input, Select } from "@exam/ui";
import { createAdminAction } from "@/lib/actions/dashboard/admins";

export function AdminCreateForm({ roles }: { roles: [string, string][] }) {
  const [state, action, pending] = useActionState(createAdminAction, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-5">
      <Input name="name" placeholder="ชื่อ" required />
      <Input name="email" type="email" placeholder="อีเมล" required />
      <Select name="role" defaultValue="VIEWER">
        {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
      <Input name="password" type="password" placeholder="รหัสผ่านชั่วคราว (10+ ตัว)" required minLength={10} />
      <Button disabled={pending}>{pending ? <Loader2 className="animate-spin" /> : <UserPlus />} เพิ่ม</Button>
      {state?.error && <Alert variant="destructive" className="sm:col-span-5">{state.error}</Alert>}
      {state?.ok && <Alert variant="success" className="sm:col-span-5">เพิ่มผู้ดูแลแล้ว</Alert>}
    </form>
  );
}
