import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  // Logins belong to one address. Send people on the old Vercel one to the real
  // site, or they look logged out. (/api stays for anything still calling it.)
  if (request.headers.get("host") === "5s-findr.vercel.app" && !request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.redirect(`https://5sfindr.com${request.nextUrl.pathname}${request.nextUrl.search}`);
  }
  return updateSession(request);
}

export const config = {
  // Run on everything except static assets, the manifest, icons and the
  // generated service worker / workbox files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/|sw.js|workbox-|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};
