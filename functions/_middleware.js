// Runs before every Function and page (static assets are excluded in _routes.json): one canonical URL per page.
//  www.dalalrider.in → dalalrider.in · /en → /en/ · /faq/ → /faq · /Ride/RELIANCE → /ride/reliance — all 301, query kept.
//  Search-phrase aliases (/bike-riding-game, /bike-game, any language prefix) 301 straight to their canonical page.
//  A miss under /en/ or /hi/ gets the 404 page in that language (the root 404.html is Hinglish).
import { isPagePath, ALIASES } from "./_lib/urls.js";
import { notFound } from "./_lib/seo.js";

export async function onRequest({ request, next }) {
  if (request.method !== "GET" && request.method !== "HEAD") return next();
  const u = new URL(request.url);
  let to = null;
  if (u.hostname.startsWith("www.")) { u.hostname = u.hostname.slice(4); to = u; }
  const path = u.pathname;
  let np = path.replace(/\/{2,}/g, "/");
  if (/^\/(en|hi)$/i.test(np)) np += "/";
  else if (np.length > 1 && np.endsWith("/") && !/^\/(en|hi)\/$/i.test(np)) np = np.replace(/\/+$/, "");
  if (np.endsWith("/index.html")) np = np.slice(0, -10) || "/";
  const lower = np.toLowerCase();
  const am = lower.match(/^(\/(en|hi))?(\/[a-z-]+)$/);
  if (am && ALIASES[am[3]]) np = (am[1] || "") + ALIASES[am[3]];
  else if (lower !== np && isPagePath(lower)) np = lower;
  if (np !== path && isPagePath(np)) { u.pathname = np; to = u; }
  if (to) return new Response(null, { status: 301, headers: { location: to.toString(), "cache-control": "public, max-age=86400" } });
  const res = await next();
  const lm = res.status === 404 && path.match(/^\/(en|hi)(\/|$)/);
  if (lm) return notFound(lm[1]);
  return res;
}
