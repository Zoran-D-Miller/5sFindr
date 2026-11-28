"use client";

import { useState, useTransition } from "react";
import { createSession, type CreateSessionInput } from "@/server/actions/drop";
import { AREA_LABELS } from "@/lib/drop";

const inputCls =
  "mt-2 w-full rounded-xl border border-ink-600 bg-ink-800 px-3.5 py-2.5 text-white placeholder:text-white/30 outline-none focus:border-pitch";

type Area = CreateSessionInput["area"];

function toLocalInput(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Area Captain: post a Session (secret venue, revealed 24h before to the list).
export function SessionForm({ areas }: { areas: Area[] }) {
  const [area, setArea] = useState<Area>(areas[0]);
  const [kickoff, setKickoff] = useState("");
  const [duration, setDuration] = useState(60);
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [price, setPrice] = useState(0);
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [directions, setDirections] = useState("");
  const [title, setTitle] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const min = toLocalInput(new Date(Date.now() + 3 * 86_400_000 + 5 * 60_000));

  function submit() {
    setError("");
    if (!kickoff) return setError("Pick a kickoff time.");
    if (!venue.trim()) return setError("Add the venue. Only you see it until 24h before kickoff.");
    start(async () => {
      const res = await createSession({
        area,
        kickoffAtIso: new Date(kickoff).toISOString(),
        durationMin: duration,
        maxPlayers,
        pricePerPlayerZar: price,
        venue,
        address,
        directions,
        title,
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-5 pb-12">
      {areas.length > 1 && (
        <div>
          <label className="text-sm font-medium text-white/70">Area</label>
          <select className={inputCls} value={area} onChange={(e) => setArea(e.target.value as Area)}>
            {areas.map((a) => (
              <option key={a} value={a}>{AREA_LABELS[a]}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="text-sm font-medium text-white/70">Kickoff (at least 3 days ahead)</label>
        <input type="datetime-local" className={inputCls} value={kickoff} min={min} onChange={(e) => setKickoff(e.target.value)} />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="text-sm font-medium text-white/70">Players</label>
          <input type="number" min={4} max={22} className={inputCls} value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))} />
        </div>
        <div>
          <label className="text-sm font-medium text-white/70">Minutes</label>
          <input type="number" min={30} max={180} step={15} className={inputCls} value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
        </div>
        <div>
          <label className="text-sm font-medium text-white/70">R each</label>
          <input type="number" min={0} className={inputCls} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-pitch/30 bg-pitch/5 p-4">
        <p className="text-sm font-bold">The secret location</p>
        <p className="text-xs text-white/50">
          Only you see this until 24h before kickoff. Then everyone on the list sees it. Everywhere else it shows as
          “Secret location · {AREA_LABELS[area]}”.
        </p>
        <input className={inputCls} placeholder="Venue (e.g. the field behind the clubhouse)" maxLength={80} value={venue} onChange={(e) => setVenue(e.target.value)} />
        <input className={inputCls} placeholder="Address (optional)" maxLength={160} value={address} onChange={(e) => setAddress(e.target.value)} />
        <textarea className={inputCls} rows={2} placeholder="How to find it: gate, parking, what to look for (optional)" maxLength={300} value={directions} onChange={(e) => setDirections(e.target.value)} />
      </div>

      <div>
        <label className="text-sm font-medium text-white/70">Name (optional)</label>
        <input className={inputCls} placeholder="e.g. Southern Session #1" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <button type="button" onClick={submit} disabled={pending} className="btn-primary w-full disabled:opacity-60">
        {pending ? "Posting…" : "Post the Session"}
      </button>
    </div>
  );
}
