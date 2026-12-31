import type { Metadata } from "next";
import Link from "next/link";
import { ClaimButton } from "@/components/claim/ClaimButton";
import { claimStatus, homeArea } from "@/lib/claim";
import { foundingNo } from "@/lib/positions";
import { AVAILABILITY } from "@/lib/waitlist";
import { claimRow } from "@/server/claim";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Claim your profile · 5sFindr", robots: { index: false } };

export default async function ClaimPage() {
  const row = await claimRow();
  const status = claimStatus(row);
  const when = AVAILABILITY.filter((a) => row?.availability?.includes(a.value)).map((a) => a.label).join(", ");
  const details = row && ([
    ["Name", row.name],
    ["Area", homeArea(row.home_neighbourhood)],
    ["Plays", when],
    ["Founding Member", row.founding_number && foundingNo(row.founding_number)],
  ] as const).filter(([, v]) => v);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 py-10">
      <p className="text-lg font-extrabold tracking-tight">5s<span className="text-pitch">Findr</span></p>
      {status === "ok" && details ? (
        <>
          <div>
            <h1 className="text-title font-black">Your profile is ready</h1>
            <p className="mt-2 text-body text-white/60">
              Filled in from what you told us when you joined the list. You can change anything after you claim it.
            </p>
          </div>
          <dl className="card space-y-3 p-5">
            {details.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 text-body">
                <dt className="shrink-0 text-white/50">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <ClaimButton />
          <p className="text-meta text-white/45">
            Free. By claiming you agree to our <Link href="/terms" className="underline">terms</Link> and{" "}
            <Link href="/privacy" className="underline">privacy policy</Link>.
          </p>
        </>
      ) : status === "claimed" ? (
        <>
          <h1 className="text-title font-black">Already claimed</h1>
          <p className="text-body text-white/60">Log in with the email address you joined the list with.</p>
          <Link href="/login?next=/profile/edit" className="btn-primary block text-center">Log in</Link>
        </>
      ) : (
        <>
          <h1 className="text-title font-black">This link doesn’t work any more</h1>
          <p className="text-body text-white/60">
            {status === "expired" ? "Claim links last 30 days." : "Open it again from the email we sent you."} You can
            also sign up with the same email address: it takes a minute and you keep your Founding Member number.
          </p>
          <Link href="/signup" className="btn-primary block text-center">Sign up</Link>
        </>
      )}
    </main>
  );
}
