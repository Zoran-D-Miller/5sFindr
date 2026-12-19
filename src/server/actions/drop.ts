"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendlyRpcError } from "@/lib/rpcErrors";

// S6 part 2 (migration 0032): The Drop + Sessions.
type Result = { ok: true } | { ok: false; error: string };

async function signedIn() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

/** "Email me when it drops" on one held game. */
export async function setDropReminder(matchId: string, on: boolean): Promise<Result> {
  const { supabase, user } = await signedIn();
  if (!user) return { ok: false, error: "Please log in." };
  const { error } = on
    ? await supabase.from("drop_reminders").insert({ user_id: user.id, match_id: matchId })
    : await supabase.from("drop_reminders").delete().eq("user_id", user.id).eq("match_id", matchId);
  if (error && error.code !== "23505") return { ok: false, error: "Could not save that. Has it dropped already?" };
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}

/** Organiser opens a held game now (announced on the next cron run). */
export async function releaseDropNow(matchId: string): Promise<Result> {
  const { supabase, user } = await signedIn();
  if (!user) return { ok: false, error: "Please log in." };
  // The DB guard only lets a pending drop move to "now" (0032).
  const { data, error } = await supabase
    .from("matches")
    .update({ drop_at: null })
    .eq("id", matchId)
    .eq("organizer_id", user.id)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "Only the organiser can open this game." };
  revalidatePath(`/matches/${matchId}`);
  return { ok: true };
}

/** Profile: email me when games drop in my area. */
export async function setDropAlerts(on: boolean): Promise<Result> {
  const { supabase, user } = await signedIn();
  if (!user) return { ok: false, error: "Please log in." };
  const { error } = await supabase
    .from("user_settings")
    .upsert({ user_id: user.id, drop_alerts: on, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { ok: false, error: "Could not save that." };
  revalidatePath("/profile/edit");
  return { ok: true };
}

export interface CreateSessionInput {
  area: "city_bowl" | "southern" | "northern";
  kickoffAtIso: string;
  durationMin: number;
  maxPlayers: number;
  pricePerPlayerZar: number;
  venue: string;
  address?: string;
  directions?: string;
  title?: string;
}

/** Area Captain posts a Session (secret venue, one a month). */
export async function createSession(input: CreateSessionInput): Promise<{ error?: string }> {
  const { supabase, user } = await signedIn();
  if (!user || user.is_anonymous) return { error: "Please log in." };
  const kickoff = new Date(input.kickoffAtIso);
  if (Number.isNaN(kickoff.getTime())) return { error: "Pick a valid kickoff time." };

  const { data, error } = await supabase.rpc("create_session", {
    p_area: input.area,
    p_kickoff: kickoff.toISOString(),
    p_duration: input.durationMin,
    p_max: input.maxPlayers,
    p_price: input.pricePerPlayerZar,
    p_venue: input.venue,
    p_address: input.address ?? null,
    p_directions: input.directions ?? null,
    p_title: input.title ?? null,
  });
  if (error || !data) return { error: friendlyRpcError(error?.message) };

  revalidatePath("/feed");
  redirect(`/matches/${data as string}?posted=1`);
}
