import "server-only";
import { createClient } from "@/lib/supabase/server";

const ADMINS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

/** Signed in with an email listed in ADMIN_EMAILS. Check it in every admin action too. */
export async function isAdmin(): Promise<boolean> {
  const { data: { user } } = await createClient().auth.getUser();
  return !!user?.email && ADMINS.includes(user.email.toLowerCase());
}
