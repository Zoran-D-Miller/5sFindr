// The site's own address, for email links, share links and calendar files.
// Production's NEXT_PUBLIC_SITE_URL still held the old *.vercel.app address,
// which Supabase doesn't accept as a return address, so email links landed on
// the home page. Never use a vercel.app address, whatever the setting says.
const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
export const SITE_URL = env && !env.endsWith(".vercel.app") ? env : "https://5sfindr.com";
