import type { DayKey, Daypart, WeeklyAvailability } from "@/lib/types";

// "Claim your profile" (S7): rules shared by the claim page and its action.
export const CLAIM_DAYS = 30;

export interface ClaimRow {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
  home_neighbourhood: string;
  availability: string[] | null;
  founding_number: number | null;
  claim_email_at: string | null;
  claimed_at: string | null;
}

export const isClaimToken = (t: string | null | undefined): t is string => !!t && /^[0-9a-f]{64}$/.test(t);

export function claimStatus(
  row: Pick<ClaimRow, "claim_email_at" | "claimed_at"> | null,
  now = Date.now(),
): "ok" | "claimed" | "expired" | "unknown" {
  if (!row?.claim_email_at) return "unknown";
  if (row.claimed_at) return "claimed";
  return now - new Date(row.claim_email_at).getTime() > CLAIM_DAYS * 864e5 ? "expired" : "ok";
}

const WEEKDAYS: DayKey[] = ["mon", "tue", "wed", "thu", "fri"];
const WEEKEND: DayKey[] = ["sat", "sun"];
// The profile grid has no "lunch", so weekday lunch counts as afternoon.
const SLOTS: Record<string, [DayKey[], Daypart]> = {
  weekday_mornings: [WEEKDAYS, "morning"],
  weekday_lunch: [WEEKDAYS, "afternoon"],
  weekday_evenings: [WEEKDAYS, "evening"],
  weekend_mornings: [WEEKEND, "morning"],
  weekend_afternoons: [WEEKEND, "afternoon"],
  weekend_evenings: [WEEKEND, "evening"],
};

export function weeklyAvailability(slots: string[] | null): WeeklyAvailability | null {
  const out: WeeklyAvailability = {};
  for (const s of slots ?? []) {
    const slot = SLOTS[s];
    if (!slot) continue;
    for (const day of slot[0]) out[day] = [...(out[day] ?? []), slot[1]];
  }
  return Object.keys(out).length ? out : null;
}

/** Waitlist answers that aren't a place on the map stay off the profile. */
export function homeArea(neighbourhood: string): string | null {
  return ["Other", "Just visiting Cape Town"].includes(neighbourhood) ? null : neighbourhood;
}

/** The profile editor allows 50 characters; the waitlist allowed 80. */
export const profileName = (name: string) => name.trim().slice(0, 50).trim();
