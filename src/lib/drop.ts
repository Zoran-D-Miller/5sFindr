// S6 part 2 (migration 0032): The Drop + Sessions, shared bits.

const TZ = "Africa/Johannesburg";
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface DropSchedule {
  dow: number; // 0 = Sunday … 3 = Wednesday
  time: string; // "19:00"
  next: string; // ISO, the coming Drop
}

/** "Wednesdays at 19:00" */
export function dropRule(s: Pick<DropSchedule, "dow" | "time">) {
  return `${DAYS[s.dow] ?? "Wednesday"}s at ${s.time}`;
}

/** "Wed 3 Dec, 19:00" */
export function dropWhen(iso: string) {
  return new Date(iso).toLocaleString("en-ZA", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ,
  });
}

/** True while a game is held for the Drop. */
export function isHeld(dropAt: string | null | undefined, now = Date.now()) {
  return !!dropAt && new Date(dropAt).getTime() > now;
}

// Sessions: earned until 48h before kickoff, venue revealed 24h before.
export const SESSION_OPEN_HOURS = 48;
export const SESSION_REVEAL_HOURS = 24;

export const AREA_LABELS: Record<"city_bowl" | "southern" | "northern", string> = {
  city_bowl: "City Bowl + Atlantic Seaboard",
  southern: "Southern Suburbs",
  northern: "Northern Suburbs",
};
