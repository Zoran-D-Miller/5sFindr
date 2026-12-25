"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/server/actions/tournament";

/** Runs a server action with a pending flag and an error message. */
export function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function run(action: () => Promise<Result | undefined>, done?: () => void) {
    setError("");
    start(async () => {
      try {
        const res = await action();
        if (res && !res.ok) setError(res.error ?? "Something went wrong. Try again.");
        else done?.();
      } catch {
        setError("No connection. Check your signal and try again.");
      }
    });
  }
  return { pending, error, setError, run };
}
