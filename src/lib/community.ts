// The WhatsApp community invite, in one place. Server only (no NEXT_PUBLIC_),
// so the link isn't sitting in the page source for scrapers: pages show it to
// members, and the waitlist form after someone joins.
// WHATSAPP_COMMUNITY_URL replaces it (e.g. after resetting the invite);
// "off", or anything that isn't a WhatsApp invite, hides it everywhere.
const CURRENT = "https://chat.whatsapp.com/BGUOFLNzLcGDauQtAiJo1I";

export function communityUrl(): string | null {
  const url = process.env.WHATSAPP_COMMUNITY_URL?.trim() || CURRENT;
  return /^https:\/\/(chat\.whatsapp\.com|whatsapp\.com\/channel)\/\S+$/.test(url) ? url : null;
}
