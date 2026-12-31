"use server";

import { revalidatePath } from "next/cache";
import { createServiceClient } from "@/lib/supabase/server";
import { isAdmin } from "@/server/admin";

/** Turn one kind of launch email on or off (0035). */
export async function setLaunchSwitch(kind: "claim" | "area", on: boolean): Promise<{ error?: string }> {
  if (!(await isAdmin())) return { error: "Not allowed." };
  if (kind !== "claim" && kind !== "area") return { error: "Unknown switch." };
  const { error } = await createServiceClient().from("app_config")
    .update({ [kind === "claim" ? "claim_emails_on" : "area_news_on"]: on === true }).eq("id", true);
  if (error) {
    console.error("[launch] switch failed:", error.message);
    return { error: "Couldn’t save that. Try again." };
  }
  revalidatePath("/admin");
  return {};
}
