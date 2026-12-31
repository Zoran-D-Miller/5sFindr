import { NextResponse, type NextRequest } from "next/server";
import { unsubscribe } from "@/server/unsubscribe";

export const dynamic = "force-dynamic";

// One-click unsubscribe (RFC 8058): the inbox's own "Unsubscribe" button POSTs
// here. Opening the address in a browser goes to the page with the button.
export async function POST(req: NextRequest) {
  const result = await unsubscribe(req.nextUrl.searchParams.get("t"));
  return NextResponse.json({ result }, { status: { done: 200, bad_link: 404, failed: 500 }[result] });
}

export function GET(req: NextRequest) {
  const dest = new URL("/unsubscribe", req.nextUrl.origin);
  dest.searchParams.set("t", req.nextUrl.searchParams.get("t") ?? "");
  return NextResponse.redirect(dest);
}
