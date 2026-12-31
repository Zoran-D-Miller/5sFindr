import { NextResponse, type NextRequest } from "next/server";
import { isClaimToken } from "@/lib/claim";
import { CLAIM_COOKIE } from "@/server/claim";

export const dynamic = "force-dynamic";

// The link in the "Claim your profile" email. Moves the token into an
// httpOnly cookie and out of the address bar, so visit stats and browser
// history never hold it. Changes nothing else: mail scanners open links too,
// so the claiming itself needs the button on /claim.
export function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const res = NextResponse.redirect(new URL("/claim", req.nextUrl.origin));
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  if (isClaimToken(params.token)) {
    res.cookies.set(CLAIM_COOKIE, params.token, {
      httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", path: "/claim", maxAge: 3600,
    });
  }
  return res;
}
