// GET /sitemap.xml: built from functions/_lib/urls.js, so new pages can't be forgotten. Every page in all 3 languages
// with hreflang alternates; lastmod = today (IST) for pages built from the daily chart data, else CONTENT_DATE.
import { LANGS, allPages, pageUrl, CONTENT_DATE } from "./_lib/urls.js";

export function sitemapXml(now = new Date()) {
  const today = new Date(now.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const alts = path => Object.keys(LANGS).map(l => `\n    <xhtml:link rel="alternate" hreflang="${LANGS[l].href}" href="${pageUrl(l, path)}"/>`).join("")
    + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl("hinglish", path)}"/>`;
  const urls = allPages().flatMap(pg => Object.keys(LANGS).map(l =>
    `  <url><loc>${pageUrl(l, pg.path).replace(/&/g, "&amp;")}</loc><lastmod>${pg.fresh ? today : CONTENT_DATE}</lastmod>`
    + `<changefreq>${pg.freq}</changefreq><priority>${(l === "hinglish" ? pg.pri : Math.max(0.1, pg.pri - 0.1)).toFixed(1)}</priority>${alts(pg.path)}\n  </url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

export const onRequestGet = () => new Response(sitemapXml(), {
  headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600, s-maxage=3600" } });
