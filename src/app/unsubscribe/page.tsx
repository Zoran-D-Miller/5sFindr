import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { unsubscribe } from "@/server/unsubscribe";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Unsubscribe · 5sFindr", robots: { index: false }, referrer: "no-referrer",
};

async function stop(form: FormData) {
  "use server";
  redirect(`/unsubscribe?r=${await unsubscribe(form.get("t"))}`);
}

// A button, not automatic: mail scanners open every link in an email.
export default function UnsubscribePage({ searchParams }: { searchParams: { t?: string; r?: string } }) {
  const { t, r } = searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-10">
      <p className="text-lg font-extrabold tracking-tight">5s<span className="text-pitch">Findr</span></p>
      {r === "done" ? (
        <>
          <h1 className="text-title font-black">You’re unsubscribed</h1>
          <p className="text-body text-white/60">
            No more launch news or invites by email. Emails about games you’re on, and alerts you switched on yourself,
            are separate: change those on your profile.
          </p>
        </>
      ) : t && !r ? (
        <>
          <h1 className="text-title font-black">Stop launch emails?</h1>
          <p className="text-body text-white/60">You won’t get launch news or game invites by email any more.</p>
          <form action={stop}>
            <input type="hidden" name="t" value={t} />
            <button type="submit" className="btn-primary w-full">Unsubscribe</button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-title font-black">That didn’t work</h1>
          <p className="text-body text-white/60">
            Open the unsubscribe link in the email again, or write to{" "}
            <a href="mailto:5sfindr@gmail.com" className="font-semibold text-pitch underline">5sfindr@gmail.com</a>.
          </p>
        </>
      )}
    </main>
  );
}
