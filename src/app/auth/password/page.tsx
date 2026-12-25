import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PasswordForm } from "@/components/auth/PasswordForm";

export const metadata = { title: "Choose a password · 5sFindr", robots: { index: false } };

export default async function PasswordPage({ searchParams }: { searchParams: { next?: string } }) {
  const raw = searchParams.next ?? "";
  const next = raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") ? raw : "/feed";
  const { data: { user } } = await createClient().auth.getUser();
  if (!user || user.is_anonymous) redirect(`/login?next=${encodeURIComponent(next)}`);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <Link href="/" className="mb-8 text-center text-xl font-extrabold tracking-tight">
        5s<span className="text-pitch">Findr</span>
      </Link>
      <h1 className="text-2xl font-black tracking-tight">Choose a password</h1>
      <p className="mt-2 break-words text-sm text-white/60">
        You’re logged in as <strong className="text-white">{user.email}</strong>. Next time, log in with this email and
        the password you choose here.
      </p>
      <PasswordForm email={user.email ?? ""} next={next} />
      <Link href={next} className="mt-4 py-1 text-center text-sm text-white/60 underline">Not now</Link>
    </main>
  );
}
