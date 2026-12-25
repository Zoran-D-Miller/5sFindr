"use client";

import { useEffect } from "react";

// Supabase sends an email link to the home page when the callback address isn't
// on its allow-list. Pass the login in the #hash on to /auth/finish.
export function EmailLinkCatcher() {
  useEffect(() => {
    const { hash, pathname } = window.location;
    if (pathname === "/auth/finish" || !/[#&](access_token|error_description)=/.test(hash)) return;
    window.location.replace(`/auth/finish?next=${encodeURIComponent(pathname === "/" ? "/feed" : pathname)}${hash}`);
  }, []);
  return null;
}
