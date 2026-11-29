"use client";

import { useState, useTransition } from "react";
import { setDropAlerts } from "@/server/actions/drop";

// Profile: email me at the weekly Drop when games open in my home area.
export function DropAlertsToggle({
  on,
  hasEmail,
  areaLabel,
  rule,
}: {
  on: boolean;
  hasEmail: boolean;
  areaLabel: string | null;
  rule: string;
}) {
  const [value, setValue] = useState(on);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const usable = hasEmail && !!areaLabel;

  function toggle() {
    setError("");
    const next = !value;
    setValue(next);
    start(async () => {
      const res = await setDropAlerts(next);
      if (!res.ok) {
        setValue(!next);
        setError(res.error);
      }
    });
  }

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-800/60 p-3">
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={value && usable} onChange={toggle} disabled={pending || !usable} className="h-4 w-4 accent-pitch" />
        <span className="flex-1">
          Email me at the Drop when games open {areaLabel ? `in ${areaLabel}` : "in my area"}
          <span className="block text-xs text-white/40">
            {!hasEmail
              ? "Needs an email on your account."
              : !areaLabel
                ? "Set your neighbourhood below (one of the 3 launch areas) to turn this on."
                : `${rule}. One email per Drop, only when a game opens in your area.`}
          </span>
        </span>
      </label>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
