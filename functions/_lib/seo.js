// Shared by the SEO Pages Functions: /, /daily, /ride/<slug> in Hinglish (no prefix), /en/… and /hi/….
// Each page is the game's own index.html (env.ASSETS) rewritten with HTMLRewriter: unique title/description/
// canonical/og, hreflang alternates, translated static text (data-i18n), a visible H1 + intro, and
// window.__DEEP so the game opens the right sheet / flow. Not a route itself (no onRequest exports).
import { loadChart } from "../api/chart.js";
import DICT from "./strings.js";

export const SITE = "https://dalalrider.in";
export const LANGS = {
  hinglish: { i: 0, pre: "", html: "en-IN", og: "en_IN", href: "en-IN" },
  en:       { i: 1, pre: "/en", html: "en-IN", og: "en_GB", href: "en" },
  hi:       { i: 2, pre: "/hi", html: "hi", og: "hi_IN", href: "hi" },
};
export const STOCKS = {
  nifty:      { y: "^NSEI",         sym: "NIFTY 50",   name: "NIFTY 50", idx: true },
  hdfcbank:   { y: "HDFCBANK.NS",   sym: "HDFCBANK",   name: "HDFC Bank" },
  reliance:   { y: "RELIANCE.NS",   sym: "RELIANCE",   name: "Reliance" },
  icicibank:  { y: "ICICIBANK.NS",  sym: "ICICIBANK",  name: "ICICI Bank" },
  infy:       { y: "INFY.NS",       sym: "INFY",       name: "Infosys" },
  bhartiartl: { y: "BHARTIARTL.NS", sym: "BHARTIARTL", name: "Bharti Airtel" },
  tcs:        { y: "TCS.NS",        sym: "TCS",        name: "TCS" },
  itc:        { y: "ITC.NS",        sym: "ITC",        name: "ITC" },
  lt:         { y: "LT.NS",         sym: "LT",         name: "L&T" },
  sbin:       { y: "SBIN.NS",       sym: "SBIN",       name: "SBI" },
  axisbank:   { y: "AXISBANK.NS",   sym: "AXISBANK",   name: "Axis Bank" },
  mm:         { y: "M&M.NS",        sym: "M&M",        name: "Mahindra & Mahindra" },
};

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const stripTags = s => String(s).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&");
// t(lang, key, vars): dictionary lookup, Hinglish fallback; vars are inserted as given (escape before passing for HTML)
export function t(lang, key, vars) {
  const e = DICT[key]; if (!e) return key;
  let s = e[LANGS[lang].i] ?? e[0];
  if (typeof s === "string" && vars) s = s.replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? vars[n] : m));
  return s;
}

const fmt = (v, inr) => (inr ? "₹" : "") + (v >= 1000 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(2));
const pct = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%";
const day = (t, lang) => { const d = new Date(t * 1000); return d.getUTCDate() + " " + t_months(lang)[d.getUTCMonth()] + " " + d.getUTCFullYear(); };
const t_months = lang => { const m = t(lang, "misc_months"); return Array.isArray(m) ? m : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; };

// 1Y change, biggest up/down day (timestamp), latest close — from the trimmed /api/chart shape
export function factsFrom(data) {
  const r = data && data.chart && data.chart.result && data.chart.result[0];
  if (!r || !r.timestamp) return null;
  const pts = r.timestamp.map((t, i) => [t, r.indicators.quote[0].close[i]]).filter(p => p[1] != null && isFinite(p[1]));
  if (pts.length < 20) return null;
  let up = { v: -1 }, dn = { v: 1 };
  for (let i = 1; i < pts.length; i++) {
    const v = pts[i][1] / pts[i - 1][1] - 1;
    if (v > up.v) up = { v, t: pts[i][0] };
    if (v < dn.v) dn = { v, t: pts[i][0] };
  }
  return { chg: (pts[pts.length - 1][1] / pts[0][1] - 1) * 100, price: pts[pts.length - 1][1],
    up: { pct: up.v * 100, t: up.t }, dn: { pct: dn.v * 100, t: dn.t } };
}

// <link rel=alternate hreflang> for one page in every language + x-default (= Hinglish, the root)
export function alternates(path) {
  const p = path === "/" ? "/" : path;
  const url = l => SITE + (LANGS[l].pre ? LANGS[l].pre + (p === "/" ? "/" : p) : p);
  return Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${LANGS[l].href}" href="${url(l)}">`).join("")
    + `<link rel="alternate" hreflang="x-default" href="${url("hinglish")}">`;
}
export const pageUrl = (lang, path) => SITE + (LANGS[lang].pre ? LANGS[lang].pre + (path === "/" ? "/" : path) : path);

function faqLd(lang) {
  const q = [1, 2, 3, 4, 5].map(n => ({ "@type": "Question", name: stripTags(t(lang, "home_faq_q" + n)),
    acceptedAnswer: { "@type": "Answer", text: stripTags(t(lang, "home_faq_a" + n)) } }));
  return { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: LANGS[lang].html, mainEntity: q };
}

// search-phrase landing pages: /bike-rider-game, /auto-rickshaw-game, /cycle-game (vehicle preselected on home)
// and /stock-market-game (opens today's Daily Ride, like /daily)
export const LANDINGS = {
  bike:   { path: "/bike-rider-game",    deep: { veh: "bike" } },
  auto:   { path: "/auto-rickshaw-game", deep: { veh: "auto" } },
  cycle:  { path: "/cycle-game",         deep: { veh: "cycle" } },
  market: { path: "/stock-market-game",  deep: { daily: 1 } },
};
const LAND_RE = Object.values(LANDINGS).map(l => `a[href="${l.path}"]`).join(", ");

// rewrite index.html for a page. m = {lang, path, title, desc, intro?, deep?, ld?}
export function rewrite(res, m) {
  const L = LANGS[m.lang], url = pageUrl(m.lang, m.path), tr = m.lang !== "hinglish";
  const set = (sel, attr, val) => [sel, { element: e => e.setAttribute(attr, val) }];
  const rules = [
    ["html", { element: e => e.setAttribute("lang", L.html) }],
    ["title", { element: e => e.setInnerContent(m.title) }],
    set('meta[name="description"]', "content", m.desc),
    set('meta[property="og:title"]', "content", m.title),
    set('meta[property="og:description"]', "content", m.desc),
    set('meta[property="og:url"]', "content", url),
    set('meta[property="og:locale"]', "content", L.og),
    set('meta[property="og:image:alt"]', "content", t(m.lang, "misc_og_image_alt")),
    set('meta[name="twitter:title"]', "content", m.title),
    set('meta[name="twitter:description"]', "content", m.desc),
    set('link[rel="canonical"]', "href", url),
    ['link[rel="alternate"][hreflang]', { element: e => e.remove() }],
    ["head", { element: e => {
      e.append(alternates(m.path), { html: true });
      if (m.deep) e.append(`<script>window.__DEEP=${JSON.stringify(m.deep).replace(/</g, "\\u003c")}</script>`, { html: true });
    } }],
  ];
  if (tr) {
    // server-side translation of the static text the game also translates at runtime (crawlers see the right language)
    rules.push(["[data-i18n]", { element: e => { const k = e.getAttribute("data-i18n"); if (DICT[k]) e.setInnerContent(String(t(m.lang, k)).replace(/href="\/(?!\/)/g, `href="${L.pre}/`), { html: true }); } }]);   // in-text links keep the language
    rules.push(["[data-i18n-aria]", { element: e => e.setAttribute("aria-label", t(m.lang, e.getAttribute("data-i18n-aria"))) }]);
    if (!m.ld) rules.push(['script[type="application/ld+json"]', { element: e => e.setInnerContent(JSON.stringify([videoGameLd(m.lang), faqLd(m.lang)]).replace(/</g, "\\u003c"), { html: true }) }]);
    // internal links keep the language
    rules.push(['a[href^="/ride/"], a[href="/daily"], ' + LAND_RE, { element: e => e.setAttribute("href", L.pre + e.getAttribute("href")) }]);
  }
  if (m.ld) rules.push(['script[type="application/ld+json"]', { element: e => e.setInnerContent(JSON.stringify(m.ld).replace(/</g, "\\u003c"), { html: true }) }]);
  if (m.intro) {
    rules.push(["h1.logo", { element: e => { e.tagName = "div"; } }]);       // the page's H1 is the intro below
    rules.push(["#seo-intro", { element: e => { e.removeAttribute("hidden"); e.setInnerContent(m.intro, { html: true }); } }]);
  }
  let rw = new HTMLRewriter();
  for (const [sel, h] of rules) rw = rw.on(sel, h);
  const out = rw.transform(res);
  const headers = new Headers(out.headers);
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("cache-control", "public, max-age=600, s-maxage=3600");
  headers.set("content-language", L.html);
  headers.delete("content-length"); headers.delete("etag");
  return new Response(out.body, { status: 200, headers });
}

function videoGameLd(lang) {
  return { "@context": "https://schema.org", "@type": "VideoGame", name: "DalalRider", alternateName: "दलाल राइडर", url: pageUrl(lang, "/"),
    description: t(lang, "misc_meta_desc"), genre: ["Racing", "Casual"], gamePlatform: "Web browser", applicationCategory: "Game",
    operatingSystem: "Any", inLanguage: LANGS[lang].html, image: SITE + "/og.png", playMode: "SinglePlayer", isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "INR" } };
}

export function indexHtml(env, request) {
  return env.ASSETS.fetch(new Request(new URL("/index.html", request.url), { headers: { accept: "text/html" } }));
}

export function notFound(lang) {
  const home = LANGS[lang].pre + "/";
  return new Response(`<!DOCTYPE html><html lang="${LANGS[lang].html}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t(lang, "seo_404_title"))}</title><meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;800&family=Rozha+One&display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1a1240;color:#fff4e0;font:18px "Baloo 2",system-ui,sans-serif;text-align:center;padding:20px}
h1{font:400 34px "Rozha One",Georgia,serif;color:#ffb627;margin:0 0 8px}a{display:inline-block;margin-top:18px;background:#ffb627;color:#1a1240;font-weight:800;padding:12px 22px;border-radius:14px;text-decoration:none}</style>
</head><body><main><h1>${esc(t(lang, "seo_404_h1"))}</h1><p>${esc(t(lang, "seo_404_body"))}</p>
<a href="${home}">${esc(t(lang, "seo_404_cta"))}</a></main></body></html>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
}

// ---- page handlers (route files just pick the language) ----
export const homeHandler = lang => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  return rewrite(page, { lang, path: "/", title: t(lang, "misc_page_title"), desc: t(lang, "misc_meta_desc") });
};

export const dailyHandler = lang => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  const title = t(lang, "seo_daily_title");
  return rewrite(page, { lang, path: "/daily", title, desc: t(lang, "seo_daily_desc"),
    intro: `<h1>${esc(t(lang, "seo_daily_h1"))}</h1>\n<p>${esc(t(lang, "seo_daily_intro"))}</p>`,
    deep: { daily: 1, title: Object.fromEntries(Object.keys(LANGS).map(l => [l, t(l, "seo_daily_title")])) } });
};

export const stockHandler = lang => async ({ request, env, params, waitUntil }) => {
  const slug = String(params.slug || "").toLowerCase();
  const s = Object.prototype.hasOwnProperty.call(STOCKS, slug) ? STOCKS[slug] : null;
  if (!s) return notFound(lang);
  const origin = new URL(request.url).origin;
  const [page, chart] = await Promise.all([
    indexHtml(env, request),
    loadChart(s.y, origin, waitUntil || (() => {})).catch(() => ({ ok: false })),
  ]);
  if (!page.ok) return page;
  const f = chart.ok ? factsFrom(chart.data) : null, inr = !s.idx;
  const v = { name: s.name, sym: s.sym };
  const title = t(lang, s.idx ? "seo_index_title" : "seo_stock_title", v);
  const desc = f ? t(lang, "seo_stock_desc", { ...v, chg: pct(f.chg) }) : t(lang, "seo_stock_desc_nofacts", v);
  const what = s.idx ? t(lang, "seo_what_idx") : t(lang, "seo_what_stock", v);
  const move = f ? " " + t(lang, "seo_stock_move", { sym: esc(s.sym), chg: pct(f.chg), up: pct(f.up.pct), upd: day(f.up.t, lang),
    dn: pct(f.dn.pct), dnd: day(f.dn.t, lang), price: fmt(f.price, inr) }) : "";
  const intro = `<h1>${esc(t(lang, "seo_stock_h1", v))}</h1>\n<p>${esc(t(lang, "seo_stock_intro", { what }))}${move} ${esc(t(lang, "seo_stock_cta"))}</p>`;
  return rewrite(page, { lang, path: "/ride/" + slug, title, desc, intro, deep: { sym: slug, period: "1Y" } });
};

export const landingHandler = (lang, key) => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  const P = LANDINGS[key], pre = LANGS[lang].pre, k = "land_" + key;
  const title = t(lang, k + "_title"), desc = t(lang, k + "_desc");
  const a = (href, label) => `<a href="${pre}${href}">${esc(label)}</a>`;
  const stocks = Object.entries(STOCKS).map(([slug, s]) => a("/ride/" + slug, s.name)).join(" · ");
  const more = Object.keys(LANDINGS).filter(x => x !== key).map(x => a(LANDINGS[x].path, t(lang, "land_" + x + "_link")))
    .concat(a("/daily", t(lang, "land_daily_link"))).join(" · ");
  const intro = `<h1>${esc(t(lang, k + "_h1"))}</h1>\n` + [1, 2, 3].map(n => `<p>${esc(t(lang, k + "_p" + n))}</p>`).join("\n")
    + `\n<p class="links">${esc(t(lang, "land_links_lead"))} ${stocks}</p>\n<p class="links">${esc(t(lang, "land_more_lead"))} ${more}</p>`;
  const url = pageUrl(lang, P.path);
  const ld = [{ ...videoGameLd(lang), url, name: "DalalRider", headline: title.replace(/ · DalalRider$/, ""), description: desc },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "DalalRider", item: pageUrl(lang, "/") },
      { "@type": "ListItem", position: 2, name: t(lang, k + "_link"), item: url }] }];
  const deep = { ...P.deep, land: key, title: Object.fromEntries(Object.keys(LANGS).map(l => [l, t(l, k + "_title")])) };
  return rewrite(page, { lang, path: P.path, title, desc, intro, deep, ld });
};
