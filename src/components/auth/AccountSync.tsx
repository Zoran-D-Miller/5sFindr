"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

// All tabs share one login. If it changed in another tab, reload this one when
// they come back to it, so it never shows buttons that belong to another account.
export function AccountSync({ userId }: { userId: string | null }) {
  useEffect(() => {
    async function check() {
      if (document.visibilityState !== "visible") return;
      const { data } = await createClient().auth.getSession();
      if ((data.session?.user.id ?? null) !== userId) window.location.reload();
    }
    const shown = (e: PageTransitionEvent) => { if (e.persisted) void check(); };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", shown);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", shown);
    };
  }, [userId]);
  return null;
}
