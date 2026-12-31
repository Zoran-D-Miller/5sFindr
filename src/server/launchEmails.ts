import { escapeHtml, type Email, type SendResult } from "@/server/email";

// S7 launch emails: "Claim your profile" and "your area unlocked". Marketing
// email, so both only go to people who ticked "Email me", say who sent them,
// and carry an unsubscribe link plus the one-click headers inboxes look for.

const CONTACT = "5sfindr@gmail.com";

export interface ClaimEmailRow {
  id: string;
  email: string;
  name: string;
  founding_number: number | null;
  claim_token: string;
  unsub_token: string;
}

export interface AreaUnlockEmailRow {
  id: string;
  area: string;
  email: string;
  name: string;
  players: number;
  weekly_games: number;
  unsub_token: string;
}

function build(
  row: { email: string; name: string; unsub_token: string },
  siteUrl: string,
  c: { subject: string; lines: string[]; button: string; link: string; after?: string },
): Email {
  const first = row.name.trim().split(/\s+/)[0] || "there";
  const token = encodeURIComponent(row.unsub_token);
  const unsub = `${siteUrl}/unsubscribe?t=${token}`;
  const why = "You get this because you ticked “Email me launch news and game invites” on 5sfindr.com.";
  const who = `Sent by 5sFindr, Cape Town. Questions: ${CONTACT}`;

  const text = [
    `Hi ${first},`, "", ...c.lines.flatMap((l) => [l, ""]), `${c.button}: ${c.link}`, "",
    ...(c.after ? [c.after, ""] : []), why, `Unsubscribe: ${unsub}`, who,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#0b0f0c;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#fff">
<div style="max-width:480px;margin:0 auto;padding:28px 22px">
  <p style="font-size:18px;font-weight:800;margin:0 0 20px">5s<span style="color:#22c55e">Findr</span></p>
  <p style="margin:0 0 12px">Hi ${escapeHtml(first)},</p>
  ${c.lines.map((l) => `<p style="margin:0 0 14px;color:#cbd5d0;line-height:1.5">${escapeHtml(l)}</p>`).join("\n  ")}
  <a href="${escapeHtml(c.link)}" style="display:block;text-align:center;background:#22c55e;color:#0b0f0c;font-weight:800;text-decoration:none;padding:14px;border-radius:14px;margin:20px 0 0">${escapeHtml(c.button)}</a>
  ${c.after ? `<p style="margin:14px 0 0;font-size:13px;color:#9aa8a1;line-height:1.5">${escapeHtml(c.after)}</p>` : ""}
  <p style="margin:28px 0 0;font-size:12px;color:#8a9891;line-height:1.5">${escapeHtml(why)} <a href="${escapeHtml(unsub)}" style="color:#cbd5d0">Unsubscribe</a>.<br>${escapeHtml(who)}</p>
</div></body></html>`;

  return {
    to: row.email,
    subject: c.subject,
    html,
    text,
    reply_to: CONTACT,
    headers: {
      "List-Unsubscribe": `<${siteUrl}/api/unsubscribe?t=${token}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export function claimEmail(row: ClaimEmailRow, siteUrl: string): Email {
  const lines = [
    "5sFindr is open. Your profile is filled in from what you told us when you joined the list, so there’s no form and no password: check it, tap once, and it’s yours.",
  ];
  if (row.founding_number) {
    lines.push(`Your Founding Member number, #${String(row.founding_number).padStart(3, "0")}, comes with it.`);
  }
  return build(row, siteUrl, {
    subject: "Your 5sFindr profile is ready to claim",
    lines,
    button: "Claim my profile",
    link: `${siteUrl}/claim/${encodeURIComponent(row.claim_token)}`,
    after: "This link is only for you: it works once, for 30 days. Don’t forward it.",
  });
}

export function areaUnlockEmail(row: AreaUnlockEmailRow, label: string, siteUrl: string): Email {
  const games = `${row.weekly_games} weekly game${row.weekly_games === 1 ? "" : "s"}`;
  return build(row, siteUrl, {
    subject: `${label} is unlocked`,
    lines: [
      `${label} just hit its target: ${row.players} players and ${games}.`,
      "You’re on the list for this area. See which games have a spot, or post your own. Both are free.",
    ],
    button: "See the games",
    link: `${siteUrl}/feed`,
  });
}

// ── Sending ──────────────────────────────────────────────────────────────
// Everyone passed in is already marked as emailed. Returns the positions that
// Resend definitely did NOT accept because of us (quota, key, domain), so the
// caller can put them back. When it's unclear (timeout, 5xx) they stay marked:
// missing one email beats sending two.
export async function deliver(
  emails: Email[],
  send: (batch: Email[]) => Promise<SendResult>,
  pauseMs = 150, // Resend allows 10 requests a second
): Promise<{ sent: number; putBack: number[]; errors: string[] }> {
  if (!emails.length) return { sent: 0, putBack: [], errors: [] };
  const all = emails.map((_, i) => i);
  const refused = (r: SendResult) => !r.ok && (!!r.skipped || [401, 403, 429].includes(r.status ?? 0));
  const invalid = (r: SendResult) => !r.ok && [400, 422].includes(r.status ?? 0);

  const res = await send(emails);
  if (res.ok) return { sent: emails.length, putBack: [], errors: [] };
  if (refused(res)) return { sent: 0, putBack: all, errors: [res.error] };
  if (!invalid(res) || emails.length === 1) return { sent: 0, putBack: [], errors: [res.error] };

  // One bad address fails the whole batch: send one by one so the rest get theirs.
  const out = { sent: 0, putBack: [] as number[], errors: [res.error] };
  for (const i of all) {
    if (pauseMs) await new Promise((r) => setTimeout(r, pauseMs));
    const one = await send([emails[i]]);
    if (one.ok) { out.sent++; continue; }
    out.errors.push(one.error);
    if (refused(one)) { out.putBack = all.slice(i); break; } // out of quota: stop here
  }
  return out;
}
