// Cloudflare Pages Function: GET /api/chart?s=RELIANCE.NS
// Fetches 1Y daily closes from Yahoo Finance on Cloudflare's edge (no browser CORS proxies),
// caches the trimmed result at the edge for a few hours, and serves it same-origin to the game.
// Only the game's own symbols are allowed, so this can't be used as an open proxy.

const ALLOWED = new Set([
  "^NSEI", "HDFCBANK.NS", "RELIANCE.NS", "ICICIBANK.NS", "INFY.NS", "BHARTIARTL.NS",
  "TCS.NS", "ITC.NS", "LT.NS", "SBIN.NS", "AXISBANK.NS", "M&M.NS",
]);
const FRESH = 3 * 3600;     // serve from edge cache for 3h (daily closes change once a day)
const ERR_TTL = 60;         // cache failures briefly so a Yahoo hiccup doesn't hammer upstream

export async function onRequestGet({ request, waitUntil }) {
  const url = new URL(request.url);
  const s = url.searchParams.get("s") || "";
  if (!ALLOWED.has(s)) return json({ error: "unknown symbol" }, 400, 3600);

  const r = await loadChart(s, url.origin, waitUntil);
  return r.ok ? r.resp : json({ error: r.error }, 502, ERR_TTL);
}

// Shared with /ride/<slug> pages: edge-cached trimmed chart → {ok,resp,data} or {ok:false,error}.
export async function loadChart(s, origin, waitUntil) {
  const cache = caches.default;
  const key = new Request(`${origin}/api/chart?s=${encodeURIComponent(s)}`);
  const hit = await cache.match(key);
  if (hit) return { ok: true, resp: hit, data: await hit.clone().json() };

  const upstream = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?range=1y&interval=1d`;
  let res;
  try {
    const r = await fetch(upstream, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; DalalRider/1.0)", "Accept": "application/json" },
      cf: { cacheTtl: FRESH, cacheEverything: true },
    });
    if (!r.ok) return { ok: false, error: `upstream ${r.status}` };
    const j = await r.json();
    res = j && j.chart && j.chart.result && j.chart.result[0];
  } catch (e) {
    return { ok: false, error: "upstream unreachable" };
  }
  if (!res || !res.timestamp || !res.indicators || !res.indicators.quote) return { ok: false, error: "bad upstream data" };
  // Same shape the game's parser already reads (chart.result[0].timestamp + indicators.quote[0].close),
  // trimmed to just what it needs (~5 KB instead of ~60 KB).
  const out = { chart: { result: [{ timestamp: res.timestamp, indicators: { quote: [{ close: res.indicators.quote[0].close }] } }] } };
  const resp = json(out, 200, FRESH);
  waitUntil(cache.put(key, resp.clone()));
  return { ok: true, resp, data: out };
}

function json(obj, status, maxAge) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge}`,
    },
  });
}
