"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createEmailClient } from "@/lib/supabase/emailAuth";
import { PRELAUNCH } from "@/lib/flags";
import { SITE_URL } from "@/lib/siteUrl";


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
  _prev: { error?: string; offer?: "link" | "password" },
  formData: FormData,
): Promise<{ error?: string; offer?: "link" | "password" }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Email and password are required." };

  try {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error?.code === "email_not_confirmed")
      return { error: "Tap the link we emailed you first. Can’t find it?", offer: "link" };
    if (error?.code === "invalid_credentials") return { error: "That email and password don’t match.", offer: "password" };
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
        data: { name, phone_number: phone, referral_code: ref || null, has_password: true },
      },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      // Supabase hides that an email already has an account (no error, no
      // identities, no email sent) and does NOT save the password they just typed.
      // Send that person a link to choose a new one, and show everyone the same
      // message so we don't reveal who has an account.
      if (data.user && !data.user.identities?.length) {
        const again = await mailer.auth.resetPasswordForEmail(email, { redirectTo: emailRedirectTo });
        if (again.error) {
          console.error("[5sFindr] password link for existing account failed:", again.error.message);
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

// "Forgot password": emails a link that logs them in and opens /auth/password.
export async function sendPasswordLink(
  _prev: { error?: string; sent?: boolean },
  formData: FormData,
): Promise<{ error?: string; sent?: boolean }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Type your email first, then tap it again." };
  try {
    const { error } = await createEmailClient().auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl(safeNext(formData.get("next"))),
    });
    if (error) {
      console.error("[5sFindr] password link failed:", error.message);
      return { error: "Couldn’t send the link. Try again in a minute." };
    }
  } catch (e) {
    return { error: authErrorMessage(e) };
  }
  return { sent: true };
}

// Choose or change the password of the account that's logged in.
export async function setPassword(_prev: { error?: string }, formData: FormData): Promise<{ error?: string }> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 6) return { error: "Use at least 6 characters." };
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous) return { error: "You’re logged out. Go to Log in and send yourself a new link." };
    let { error } = await supabase.auth.updateUser({ password, data: { has_password: true } });
    // Typed the password they already have: that's fine, it works.
    if (error?.code === "same_password") ({ error } = await supabase.auth.updateUser({ data: { has_password: true } }));
    if (error?.code === "reauthentication_needed")
      return { error: "For safety, log out, tap “Forgot password?” and use the link we email you." };
    if (error) return { error: error.message };
  } catch (e) {
    return { error: authErrorMessage(e) };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  redirect("/");
}
