"use server";

import { redirect } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { claimStatus, homeArea, profileName, weeklyAvailability } from "@/lib/claim";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { claimRow } from "@/server/claim";

export type ClaimState = { error?: string; login?: boolean };

// One tap: make the account, copy the waitlist details over, log them in.
// The link was sent to this address, so opening it proves the inbox is theirs
// (same as a normal email login link). It can only ever CREATE an account:
// once one exists for the address, they log in the normal way.
export async function claimProfile(_prev: ClaimState, _form: FormData): Promise<ClaimState> {
  try {
    const row = await claimRow();
    const status = claimStatus(row);
    if (!row || status !== "ok") {
      return status === "claimed"
        ? { error: "This profile is already claimed. Log in with your email.", login: true }
        : { error: "This link has expired. Open the newest email from us, or sign up with the same address." };
    }

    const admin = createServiceClient();
    const name = profileName(row.name);
    // handle_new_user() makes the profile from this and carries the Founding
    // Member number over, because the email matches the waitlist row.
    const made = await admin.auth.admin.createUser({
      email: row.email,
      email_confirm: true,
      user_metadata: { name, phone_number: row.whatsapp },
    });
    if (made.error || !made.data.user) {
      if (made.error?.code === "email_exists") {
        return { error: "You already have an account with this email. Log in to use it.", login: true };
      }
      throw new Error(`create user: ${made.error?.message ?? "no user"}`);
    }

    // From here the account exists, so a hiccup must not lock them out.
    const [filled, marked] = await Promise.all([
      admin.from("profiles").update({
        neighborhood: homeArea(row.home_neighbourhood),
        weekly_availability: weeklyAvailability(row.availability),
      }).eq("id", made.data.user.id),
      admin.from("waitlist").update({ claimed_at: new Date().toISOString() }).eq("id", row.id),
    ]);
    if (filled.error) console.error("[claim] pre-fill failed:", filled.error.message);
    if (marked.error) console.error("[claim] marking failed:", marked.error.message);

    const link = await admin.auth.admin.generateLink({ type: "magiclink", email: row.email }); // sends nothing
    const props = link.data?.properties;
    const login = props
      ? await createClient().auth.verifyOtp({ token_hash: props.hashed_token, type: props.verification_type as EmailOtpType })
      : null;
    if (!login || login.error) {
      console.error("[claim] login failed:", link.error?.message ?? login?.error?.message);
      return { error: "Your profile is ready. Log in with an email link to open it.", login: true };
    }
  } catch (e) {
    console.error("[claim] failed:", e instanceof Error ? e.message : e);
    return { error: "Something went wrong on our side. Try again in a minute." };
  }
  redirect("/profile/edit"); // outside try: redirect() throws by design
}
