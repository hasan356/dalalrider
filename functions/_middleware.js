// Runs before every Function and page (static assets are excluded in _routes.json): one canonical URL per page.
//  www.dalalrider.in → dalalrider.in · /en → /en/ · /faq/ → /faq · /Ride/RELIANCE → /ride/reliance — all 301, query kept.
import { isPagePath } from "./_lib/urls.js";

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
  if (lower !== np && isPagePath(lower)) np = lower;
  if (np !== path && isPagePath(np)) { u.pathname = np; to = u; }
  if (to) return new Response(null, { status: 301, headers: { location: to.toString(), "cache-control": "public, max-age=86400" } });
  return next();
}
