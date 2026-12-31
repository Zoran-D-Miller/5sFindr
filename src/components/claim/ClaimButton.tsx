"use client";

import Link from "next/link";
import { useFormState, useFormStatus } from "react-dom";
import { claimProfile } from "@/server/actions/claim";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full disabled:opacity-60">
      {pending ? "Claiming…" : "Claim my profile"}
    </button>
  );
}

export function ClaimButton() {
  const [state, action] = useFormState(claimProfile, {});
  return (
    <form action={action} className="space-y-3">
      {state.error && <p className="text-sm text-red-400" role="alert">{state.error}</p>}
      {state.login ? <Link href="/login?next=/profile/edit" className="btn-primary block text-center">Log in</Link> : <Submit />}
    </form>
  );
}
