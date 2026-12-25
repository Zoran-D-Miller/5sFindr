import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { TournamentForm } from "@/components/tournament/TournamentForm";

export const metadata: Metadata = { title: "Run a tournament · 5sFindr" };

// Members only (middleware sends everyone else to /login).
export default async function NewTournamentPage() {
  const { data } = await createClient().from("locations").select("name").eq("is_seeded", true).order("name").returns<{ name: string }[]>();
  return (
    <>
      <h1 className="text-2xl font-black tracking-tight">Run a tournament</h1>
      <p className="mb-6 mt-1 text-sm text-white/50">
        Free. Share one link, captains enter their teams, and the fixtures, table and knockout sort themselves out.
      </p>
      <div className="pb-12">
        <TournamentForm venues={(data ?? []).map((v) => v.name)} />
      </div>
    </>
  );
}
