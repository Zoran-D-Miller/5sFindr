import { createClient } from "@/lib/supabase/server";
import { areaLabel, type AreaKey } from "@/lib/areas";

// In-app area unlock announcement: shown for 14 days after an area first
// reached its target (public.area_unlocks, 0035). Nothing to show → nothing.
export async function AreaUnlocked() {
  const since = new Date(Date.now() - 14 * 864e5).toISOString();
  const { data } = await createClient().from("area_unlocks").select("area, players, weekly_games")
    .gte("unlocked_at", since).order("unlocked_at", { ascending: false })
    .returns<{ area: AreaKey; players: number; weekly_games: number }[]>();
  if (!data?.length) return null;
  return (
    <ul className="mb-5 space-y-2">
      {data.map((a) => (
        <li key={a.area} className="rounded-2xl border border-pitch/40 bg-pitch/10 px-4 py-3">
          <p className="text-sm font-bold text-pitch">{areaLabel(a.area)} is unlocked</p>
          <p className="text-xs text-white/60">
            It hit its target with {a.players} players and {a.weekly_games} weekly games.
          </p>
        </li>
      ))}
    </ul>
  );
}
