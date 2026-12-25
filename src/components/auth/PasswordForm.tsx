"use client";

import { useFormState, useFormStatus } from "react-dom";
import { setPassword } from "@/server/actions/auth";
import { PasswordInput } from "./PasswordInput";

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full">
      {pending ? "Saving…" : "Save password"}
    </button>
  );
}

export function PasswordForm({ email, next }: { email: string; next: string }) {
  const [state, action] = useFormState(setPassword, {});
  return (
    <form action={action} className="mt-6 space-y-3">
      {/* Lets the browser's password manager save it under the right email. */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <input type="hidden" name="next" value={next} />
      <PasswordInput placeholder="New password (6+ characters)" autoComplete="new-password" />
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      <Save />
    </form>
  );
}
