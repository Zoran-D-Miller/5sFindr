"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createEmailClient } from "@/lib/supabase/emailAuth";
import { PRELAUNCH } from "@/lib/flags";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://5sfindr.com";

function safeNext(next: FormDataEntryValue | null): string {
  const n = typeof next === "string" ? next : "";
  // only allow same-site relative paths
  return n.startsWith("/") && !n.startsWith("//") ? n : "/profile/edit";
}

const callbackUrl = (next: string) => `${SITE_URL}/auth/callback?next=${encodeURIComponent(next)}`;

// supabase-js returns "fetch failed" when it can't reach the Supabase URL, and
// a missing env throws our requireEnv message. Both are config issues, not user
// errors — translate them into something actionable and log the real cause.
function authErrorMessage(e: unknown): string {
  const raw = e instanceof Error ? e.message : String(e);
  console.error("[5sFindr] auth action failed:", raw);
  if (raw.includes("fetch failed") || raw.toLowerCase().includes("network")) {
    return "Couldn’t reach the server. The site may be misconfigured — try again shortly.";
  }
  if (raw.includes("Missing env var")) {
    return "Server isn’t configured yet. Please try again later.";
  }
  return raw;
}

export async function signIn(
  _prev: { error?: string; offerLink?: boolean },
  formData: FormData,
): Promise<{ error?: string; offerLink?: boolean }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email and password are required." };

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed")
      return { error: "Tap the link we emailed you first. Can’t find it?", offerLink: true };
    if (error?.code === "invalid_credentials") return { error: "That email and password don’t match.", offerLink: true };
    if (error) return { error: error.message };
  } catch (e) {
    return { error: authErrorMessage(e) };
  }

  redirect(safeNext(formData.get("next"))); // outside try: redirect() throws by design
}

export async function signUp(
  _prev: { error?: string; sentTo?: string },
  formData: FormData,
): Promise<{ error?: string; sentTo?: string }> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const ref = String(formData.get("ref") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const next = formData.get("next");

  if (!name) return { error: "What should we call you?" };
  if (!email || !password) return { error: "Email and password are required." };
  if (password.length < 6) return { error: "Password must be at least 6 characters." };
  // Mandatory mobile number (no OTP — just captured). SA numbers are ~10 digits.
  if (!phone) return { error: "Mobile number is required." };
  if (phone.replace(/\D/g, "").length < 9) return { error: "Enter a valid mobile number." };

  // name + referral_code go into raw_user_meta_data — the handle_new_user()
  // trigger reads these the instant the auth.users row is inserted, then
  // creates the profile, grants 1 free token, starts the 30-day trial, and
  // (if ref is valid) awards the referrer +7 days. All in one transaction.
  try {
    const mailer = createEmailClient();
    const emailRedirectTo = callbackUrl(safeNext(next));
    const { data, error } = await mailer.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo,
        data: { name, phone_number: phone, referral_code: ref || null },
      },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      // Supabase hides that an email already has an account (no error, no
      // identities, no email sent). Send that person a sign-in link, and show
      // everyone the same message so we don't reveal who has an account.
      if (data.user && !data.user.identities?.length) {
        const again = await mailer.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo } });
        if (again.error) {
          console.error("[5sFindr] sign-in link for existing account failed:", again.error.message);
          return { error: "Couldn’t send the email. Try again in a minute." };
        }
      }
      return { sentTo: email };
    }
    // Email confirmation switched off in Supabase: they're in already.
    const { error: saveError } = await createClient().auth.setSession(data.session);
    if (saveError) return { error: saveError.message };
  } catch (e) {
    return { error: authErrorMessage(e) };
  }

  redirect(safeNext(next));
}

// Email magic link (passwordless). While PRELAUNCH is on it only signs in
// existing accounts, except on the /organise path (intent=organise), which is
// how organisers get an account during the soft launch.
export async function sendMagicLink(
  _prev: { error?: string; sent?: boolean },
  formData: FormData,
): Promise<{ error?: string; sent?: boolean }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email." };
  const next = safeNext(formData.get("next"));
  try {
    const { error } = await createEmailClient().auth.signInWithOtp({
      email,
      options: {
        // "join" = the email fallback on a game page when guest sign-in is off (see GuestJoin).
        shouldCreateUser: !PRELAUNCH || ["organise", "join"].includes(String(formData.get("intent"))),
        emailRedirectTo: callbackUrl(next),
      },
    });
    if (error) {
      console.error("[5sFindr] magic link failed:", error.message);
      // Don't reveal whether an account exists.
      if (!error.message.toLowerCase().includes("signups not allowed")) {
        return { error: "Couldn’t send the link. Try again shortly." };
      }
    }
  } catch (e) {
    return { error: authErrorMessage(e) };
  }
  return { sent: true };
}

export async function signOut(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}
