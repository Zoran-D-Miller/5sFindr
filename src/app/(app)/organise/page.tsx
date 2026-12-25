import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PasswordlessOptions } from "@/components/auth/PasswordlessOptions";
import { getAuthSettings } from "@/lib/authSettings";

const KINDS = {
  game: {
    href: "/matches/new", icon: "⚽", label: "Post a game", blurb: "One game or a weekly slot. Players tap “I’m in”.",
    heading: "Run a game? Post it here, free.",
    points: [
      "Keep your booking and your group. Post the game here too.",
      "One link for WhatsApp: players tap “I’m in”, no app needed.",
      "The list fills itself. Tick who’s paid and who showed up.",
    ],
  },
  tournament: {
    href: "/tournaments/new", icon: "🏆", label: "Run a tournament", blurb: "4 to 16 teams. Fixtures, table and knockout.",
    heading: "Run a tournament here, free.",
    points: [
      "One link for WhatsApp: captains enter their own teams.",
      "One tap makes the fixtures and kick-off times.",
      "Enter the scores. The table and knockout update themselves.",
    ],
  },
} as const;
type Kind = keyof typeof KINDS;
type Props = { searchParams: { for?: string } };

const picked = (s: Props["searchParams"]): Kind | null => (s.for === "game" || s.for === "tournament" ? s.for : null);

export function generateMetadata({ searchParams }: Props): Metadata {
  return picked(searchParams) === "tournament"
    ? { title: "Run a 5-a-side tournament, free · 5sFindr", description: "Share one link, captains enter their teams, and the fixtures, table and knockout sort themselves out." }
    : { title: "Run a 5-a-side? Post it free · 5sFindr", description: "Your group, your slot, free. Post your game, share one link to WhatsApp, never cancel for being 2 short." };
}

// The one place for "I want to run something": pick a game or a tournament.
// Members go straight to the form; new organisers make an account here first
// (open under the pre-launch gate), then land on the form they picked.
export default async function OrganisePage({ searchParams }: Props) {
  const choice = picked(searchParams);
  const { data: { user } } = await createClient().auth.getUser();
  const member = !!user && !user.is_anonymous;
  if (member && choice) redirect(KINDS[choice].href);

  const current = choice ?? "game";
  const kind = KINDS[current];
  const auth = member ? null : await getAuthSettings();

  return (
    <>
      <h1 className="text-2xl font-black tracking-tight">{member ? "What are you running?" : kind.heading}</h1>
      <div className={`mt-4 grid gap-3 ${member ? "" : "grid-cols-2"}`}>
        {(Object.keys(KINDS) as Kind[]).map((k) => {
          const on = !member && k === current;
          return (
            <Link
              key={k}
              href={member ? KINDS[k].href : `/organise?for=${k}`}
              replace={!member}
              scroll={false}
              aria-current={on ? "true" : undefined}
              className={`rounded-2xl border p-4 transition hover:border-pitch ${on || member ? "border-pitch/60 bg-pitch/10" : "border-ink-600 bg-ink-800/60"}`}
            >
              <span aria-hidden className="text-2xl">{KINDS[k].icon}</span>
              <span className="mt-1 block font-bold">{KINDS[k].label}</span>
              {member && <span className="mt-0.5 block text-sm text-white/55">{KINDS[k].blurb}</span>}
            </Link>
          );
        })}
      </div>

      {auth && (
        <>
          <ul className="mt-5 space-y-1.5 text-sm text-white/60">
            {kind.points.map((p) => <li key={p}>· {p}</li>)}
          </ul>
          <PasswordlessOptions key={current} next={kind.href} allowGoogle={auth.google} intent="organise" passwordHint={false} />
          <p className="mt-6 text-center text-sm text-white/50">
            Already have an account?{" "}
            <Link href={`/login?next=${kind.href}`} className="font-semibold text-pitch">
              Log in
            </Link>
          </p>
        </>
      )}
    </>
  );
}
