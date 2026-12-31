"use client";

import { useState, useTransition } from "react";
import { setLaunchSwitch } from "@/server/actions/launch";

export function LaunchSwitch({ kind, on, warning }: { kind: "claim" | "area"; on: boolean; warning: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        disabled={pending}
        aria-pressed={on}
        onClick={() => {
          if (!on && !window.confirm(warning)) return;
          start(async () => setError((await setLaunchSwitch(kind, !on)).error ?? ""));
        }}
        className={`rounded-full px-4 py-1.5 text-xs font-bold disabled:opacity-60 ${on ? "bg-pitch text-ink-900" : "border border-ink-600 text-white/60"}`}
      >
        {pending ? "Saving…" : on ? "On · turn off" : "Off · turn on"}
      </button>
      {error && <p className="mt-1 text-xs text-red-400" role="alert">{error}</p>}
    </div>
  );
}
