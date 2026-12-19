import { escapeHtml, type Email } from "@/server/email";

// "It's dropped" email (S6 part 2). One per person per Drop, listing every
// game that opened for them: games they asked to be reminded about, and (with
// Drop alerts on) games in their home area. Claimed by /api/cron/checkins
// through claim_drop_alert_emails() (0032).

export interface DropGame {
  share_slug: string;
  title: string | null;
  kickoff_at: string;
  venue: string | null;
  neighborhood: string | null;
  spots_left: number;
}

export interface DropAlertRow {
  email: string;
  name: string | null;
  games: DropGame[];
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-ZA", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
    hour12: false, timeZone: "Africa/Johannesburg",
  });
}

export function dropAlertEmail(row: DropAlertRow, siteUrl: string): Email {
  const first = (row.name ?? "").split(" ")[0] || "there";
  const n = row.games.length;
  const subject = n === 1 ? `It's dropped: ${when(row.games[0].kickoff_at)}` : `The Drop: ${n} games just opened`;
  const lead = n === 1 ? "A game just opened at the Drop. Spots are first come, first served." : `${n} games just opened at the Drop. Spots are first come, first served.`;
  const settings = `${siteUrl}/profile/edit`;
  const footer = "You get this because you asked to hear about this Drop or turned on Drop alerts. Turn alerts off on your profile:";

  const lines = row.games.map((g) => {
    const where = [g.title, g.venue, g.neighborhood].filter(Boolean).join(" · ");
    return { where, kickoff: when(g.kickoff_at), spots: `${g.spots_left} spot${g.spots_left === 1 ? "" : "s"} left`, link: `${siteUrl}/m/${encodeURIComponent(g.share_slug)}` };
  });

  const text = [
    `Hi ${first},`,
    "",
    lead,
    "",
    ...lines.flatMap((l) => [`${l.kickoff} · ${l.where}`, `${l.spots}. I'm in: ${l.link}`, ""]),
    `${footer} ${settings}`,
  ].join("\n");

  const cards = lines
    .map(
      (l) => `<div style="border:1px solid #23302a;border-radius:16px;padding:14px 16px;margin:0 0 14px">
    <p style="margin:0;font-weight:700">${escapeHtml(l.kickoff)}</p>
    <p style="margin:4px 0 0;color:#9aa8a1">${escapeHtml(l.where)}</p>
    <p style="margin:4px 0 12px;color:#22c55e;font-weight:700">${escapeHtml(l.spots)}</p>
    <a href="${escapeHtml(l.link)}" style="display:block;text-align:center;background:#22c55e;color:#0b0f0c;font-weight:800;text-decoration:none;padding:12px;border-radius:12px">I'm in</a>
  </div>`,
    )
    .join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#0b0f0c;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#fff">
<div style="max-width:480px;margin:0 auto;padding:28px 22px">
  <p style="font-size:18px;font-weight:800;margin:0 0 20px">5s<span style="color:#22c55e">Findr</span></p>
  <p style="margin:0 0 12px">Hi ${escapeHtml(first)},</p>
  <p style="margin:0 0 18px;color:#cbd5d0;line-height:1.5">${escapeHtml(lead)}</p>
  ${cards}
  <p style="margin:24px 0 0;font-size:12px;color:#6b7a72">${escapeHtml(footer)} <a href="${escapeHtml(settings)}" style="color:#9aa8a1">your profile</a>.</p>
</div></body></html>`;

  return { to: row.email, subject, html, text };
}
