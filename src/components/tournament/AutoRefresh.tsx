"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Keeps scores fresh for people watching: re-reads the page every 30 seconds while it's on screen. */
export function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30_000);
    return () => clearInterval(id);
  }, [router]);
  return null;
}
