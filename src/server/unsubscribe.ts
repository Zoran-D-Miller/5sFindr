import "server-only";
import { createServiceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** "bad_link" = not one of ours. Repeating it is fine. */
export async function unsubscribe(token: unknown): Promise<"done" | "bad_link" | "failed"> {
  if (typeof token !== "string" || !UUID.test(token)) return "bad_link";
  const { data, error } = await createServiceClient().rpc("unsubscribe_waitlist", { p_token: token });
  if (error) {
    console.error("[unsubscribe] failed:", error.message);
    return "failed";
  }
  return data ? "done" : "bad_link";
}
