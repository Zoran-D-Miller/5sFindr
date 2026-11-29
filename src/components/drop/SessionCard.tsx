import { dropWhen, SESSION_OPEN_HOURS, SESSION_REVEAL_HOURS } from "@/lib/drop";

export interface SessionVenue {
  venue_name: string;
  address: string | null;
  directions: string | null;
}

export interface SessionEligibility {
  eligible: boolean;
  games_played: number;
  brought: number;
}

// S6 Sessions: a secret-location game run by an Area Captain. The venue is
// shown to the Captain, and to people on the list from 24h before kickoff
// (RLS on session_details, 0032). Until 48h before kickoff only players
// who've earned it can claim a spot.
export function SessionCard({
  area,
  kickoffIso,
  venue,
  isOrganizer,
  eligibility,
}: {
  area: string | null;
  kickoffIso: string;
  venue: SessionVenue | null;
  isOrganizer: boolean;
  eligibility: SessionEligibility | null;
}) {
  const kickoff = new Date(kickoffIso).getTime();
  const revealAt = new Date(kickoff - SESSION_REVEAL_HOURS * 3_600_000).toISOString();
  const openAt = new Date(kickoff - SESSION_OPEN_HOURS * 3_600_000).toISOString();
  const earnedWindow = Date.now() < kickoff - SESSION_OPEN_HOURS * 3_600_000;
  const revealed = Date.now() >= kickoff - SESSION_REVEAL_HOURS * 3_600_000;
  const maps = venue
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([venue.venue_name, venue.address, "Cape Town"].filter(Boolean).join(", "))}`
    : null;

  return (
    <section className="space-y-3 rounded-2xl border border-pitch/40 bg-ink-800/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-pitch">Session</p>
        <p className="text-xs text-white/50">Run by an Area Captain</p>
      </div>

      {venue ? (
        <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-3">
          <p className="text-xs text-white/40">
            {isOrganizer && !revealed ? `Venue: only you see this until ${dropWhen(revealAt)}` : "Location"}
          </p>
          <p className="mt-0.5 font-bold">{venue.venue_name}</p>
          {venue.address && <p className="text-sm text-white/70">{venue.address}</p>}
          {venue.directions && <p className="mt-1 text-sm text-white/60">{venue.directions}</p>}
          {maps && (
            <a href={maps} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-pitch underline">
              Open in Maps
            </a>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-ink-600 p-3 text-center">
          <p className="font-display text-2xl font-black tracking-wide">SECRET LOCATION</p>
          <p className="text-sm text-white/60">{area ?? "Cape Town"}</p>
          <p className="mt-1 text-xs text-white/45">
            {revealed ? "Shown to the people on the list." : `Revealed ${dropWhen(revealAt)} to the people on the list.`}
          </p>
        </div>
      )}

      {earnedWindow ? (
        <p className="text-xs text-white/55">
          Spots go first to players who’ve earned them: shown up for 3 games, or brought a new player who has played.
          Any spots left open to everyone from {dropWhen(openAt)}.
          {eligibility && !isOrganizer && (
            <span className={`mt-1 block font-semibold ${eligibility.eligible ? "text-pitch" : "text-white/70"}`}>
              {eligibility.eligible
                ? "You’ve earned a spot. Claim it below."
                : `You: ${Math.min(eligibility.games_played, 3)} of 3 games played.`}
            </span>
          )}
        </p>
      ) : (
        <p className="text-xs text-white/55">Any spots left are open to everyone with the link.</p>
      )}
    </section>
  );
}
