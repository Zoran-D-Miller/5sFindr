import { loadInvite } from "@/lib/invite";

// S6 The Drop: "Add the Drop to my calendar" (.ics, 15-minute event at drop
// time with the game link). No account needed.
export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://5sfindr.com";

function stamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const m = await loadInvite(params.slug);
  if (!m || !m.drop_at || new Date(m.drop_at).getTime() <= Date.now()) {
    return new Response("This game isn't waiting for a Drop.", { status: 404 });
  }

  const start = new Date(m.drop_at);
  const end = new Date(start.getTime() + 15 * 60_000);
  const link = `${SITE_URL}/m/${encodeURIComponent(params.slug)}`;
  const what = m.title || m.location?.name || "5-a-side";
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//5sFindr//The Drop//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:drop-${m.id}@5sfindr.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`5sFindr Drop: ${what}`)}`,
    `DESCRIPTION:${esc(`Spots open now. Tap "I'm in": ${link}`)}`,
    `URL:${link}`,
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc("The Drop is open")}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="5sfindr-drop.ics"`,
    },
  });
}
