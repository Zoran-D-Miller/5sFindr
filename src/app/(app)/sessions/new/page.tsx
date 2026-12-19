import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SessionForm } from "@/components/drop/SessionForm";
import type { CreateSessionInput } from "@/server/actions/drop";

// Area Captains post a Session here (S6 part 2, migration 0032). Captain
// status is earned automatically by running a weekly game.
export default async function NewSessionPage() {
  const supabase = createClient();
  const { data } = await supabase.rpc("my_captain_areas");
  const areas = ((data as string[] | null) ?? []).filter((a): a is CreateSessionInput["area"] =>
    a === "city_bowl" || a === "southern" || a === "northern",
  );

  return (
    <>
      <h1 className="mb-2 text-2xl font-black tracking-tight">Run a Session</h1>
      <p className="mb-6 text-sm text-white/60">
        A game at a secret location in your area, one a month. Players who’ve earned it claim spots first; the
        location is shown to the list 24 hours before kickoff.
      </p>
      {areas.length > 0 ? (
        <SessionForm areas={areas} />
      ) : (
        <div className="space-y-3 rounded-2xl border border-ink-700 bg-ink-800/60 p-4 text-sm text-white/70">
          <p className="font-bold text-white">Sessions are run by Area Captains.</p>
          <p>
            You become a Captain for an area by running a weekly game there: 3 played games in one weekly series, each
            with at least 4 players ticked, the last one in the past 60 days. It happens automatically.
          </p>
          <Link href="/matches/new" className="btn-primary block text-center">Post a weekly game</Link>
        </div>
      )}
    </>
  );
}
