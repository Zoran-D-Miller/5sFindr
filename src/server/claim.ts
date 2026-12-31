import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";
import { isClaimToken, type ClaimRow } from "@/lib/claim";

export const CLAIM_COOKIE = "claim";

/** The waitlist row behind the claim link this browser opened, if any. */
export async function claimRow(): Promise<ClaimRow | null> {
  const token = cookies().get(CLAIM_COOKIE)?.value;
  if (!isClaimToken(token)) return null;
  const { data, error } = await createServiceClient().from("waitlist")
    .select("id, email, name, whatsapp, home_neighbourhood, availability, founding_number, claim_email_at, claimed_at")
    .eq("claim_token_hash", createHash("sha256").update(token).digest("hex"))
    .maybeSingle<ClaimRow>();
  if (error) throw new Error(`claim lookup: ${error.message}`);
  return data;
}
