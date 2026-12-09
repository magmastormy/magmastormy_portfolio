/**
 * The site's public address, used for share previews and the sitemap.
 * Set NEXT_PUBLIC_SITE_URL once you have a custom domain; on Vercel it falls
 * back to the project's production address automatically.
 */
export const siteUrl = (() => {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3100";
})();
