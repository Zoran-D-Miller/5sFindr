"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

// Email links end here with the login in the URL #hash, which only the browser
// can read. Save it as the session cookie, then carry on to ?next=.
export default function FinishSignIn() {
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const raw = new URLSearchParams(window.location.search).get("next") ?? "/feed";
    const next = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/feed";
    // Take the login out of the address bar and history straight away.
    window.history.replaceState(null, "", window.location.pathname);

    void (async () => {
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");
      const supabase = createClient();
      let ok = false;
      let dest = next;
      if (access_token && refresh_token) {
        const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
        if (error) console.error("[auth/finish]", error.message);
        ok = !error;
        // "Forgot password" link, or an account made by email link that has no
        // password yet: choose one now, so logging in with it works next time.
        if (ok && (hash.get("type") === "recovery" || !data.user?.user_metadata?.has_password))
          dest = `/auth/password?next=${encodeURIComponent(next)}`;
      } else {
        ok = !!(await supabase.auth.getUser()).data.user; // used link opened again, still logged in
      }
      window.location.replace(
        ok
          ? dest
          : `/login?${new URLSearchParams({ next, error: "That link was already used, or a newer one replaced it. Each link works once. Log in below or send yourself a new one." })}`,
      );
    })();
  }, []);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 text-center">
      <p className="text-body font-semibold text-white/70" role="status">Logging you in…</p>
    </main>
  );
}
