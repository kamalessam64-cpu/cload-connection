"use client";

import { useActionState } from "react";
import { adminLoginAction, type AdminState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function AdminLoginForm() {
  const [state, action, pending] = useActionState<AdminState, FormData>(adminLoginAction, {});
  return (
    <form action={action} className="grid max-w-[420px] gap-4">
      <Label>Email<Input name="email" type="email" autoComplete="username" required /></Label>
      <Label>Password<Input name="password" type="password" autoComplete="current-password" required /></Label>
      <Button type="submit" disabled={pending} className="w-fit">{pending ? "Signing in" : "Sign in"}</Button>
      {state.error && <p role="alert" className="text-[14px] text-red-300">{state.error}</p>}
    </form>
  );
}
