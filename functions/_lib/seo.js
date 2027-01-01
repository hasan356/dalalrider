// Shared by the SEO Pages Functions: /, /daily, /ride/<slug>, the game landings in Hinglish (no prefix), /en/… and /hi/….
// Each game page is the game's own index.html (env.ASSETS) rewritten with HTMLRewriter: unique title/description/
// canonical/og, hreflang alternates, translated static text (data-i18n), a visible H1 + intro, breadcrumbs, related
// links, the site footer, JSON-LD, and window.__DEEP so the game opens the right sheet / flow.
// Content pages (/faq, /seekho…) are standalone HTML: see content.js. Not a route itself (no onRequest exports).
import { loadChart } from "../api/chart.js";
import DICT from "./strings.js";
import PAGES from "./pages.js";
import { SITE, LANGS, STOCKS, LANDINGS, pageUrl, pagePath } from "./urls.js";
export { SITE, LANGS, STOCKS, LANDINGS, pageUrl, pagePath };

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const stripTags = s => String(s).replace(/<[^>]*>/g, "").replace(/&amp;/g, "&");
const fill = (s, vars) => (typeof s === "string" && vars ? s.replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? vars[n] : m)) : s);
// t(lang, key, vars): dictionary lookup, Hinglish fallback; vars are inserted as given (escape before passing for HTML)
export function t(lang, key, vars) {
  const e = DICT[key]; if (!e) return key;
  return fill(e[LANGS[lang].i] ?? e[0], vars);
}
// p(lang, entry, vars): pick a language from a pages.json entry {hinglish,en,hi}
export const p = (lang, e, vars) => fill(e ? e[lang] ?? e.hinglish : "", vars);
// root-relative links inside copy keep the page's language
export const relink = (lang, html) => String(html).replace(/href="\/(?!\/)/g, `href="${LANGS[lang].pre}/`);
const json = v => JSON.stringify(v).replace(/</g, "\\u003c");

const fmt = (v, inr) => (inr ? "₹" : "") + (v >= 1000 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(2));
const pct = v => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%";
const t_months = lang => { const m = t(lang, "misc_months"); return Array.isArray(m) ? m : ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; };
const day = (ts, lang) => { const d = new Date(ts * 1000); return d.getUTCDate() + " " + t_months(lang)[d.getUTCMonth()] + " " + d.getUTCFullYear(); };

// 1Y change, biggest up/down day, year high/low, first/last close — from the trimmed /api/chart shape
export function factsFrom(data) {
  const r = data && data.chart && data.chart.result && data.chart.result[0];
  if (!r || !r.timestamp) return null;
  const pts = r.timestamp.map((ts, i) => [ts, r.indicators.quote[0].close[i]]).filter(q => q[1] != null && isFinite(q[1]));
  if (pts.length < 20) return null;
  let up = { v: -1 }, dn = { v: 1 }, hi = pts[0], lo = pts[0];
  for (let i = 1; i < pts.length; i++) {
    const v = pts[i][1] / pts[i - 1][1] - 1;
    if (v > up.v) up = { v, t: pts[i][0] };
    if (v < dn.v) dn = { v, t: pts[i][0] };
    if (pts[i][1] > hi[1]) hi = pts[i];
    if (pts[i][1] < lo[1]) lo = pts[i];
  }
  const first = pts[0], last = pts[pts.length - 1];
  return { chg: (last[1] / first[1] - 1) * 100, price: last[1], first, last, hi, lo,
    up: { pct: up.v * 100, t: up.t }, dn: { pct: dn.v * 100, t: dn.t } };
}

// <link rel=alternate hreflang> for one page in every language + x-default (= Hinglish, the root)
export function alternates(path) {
  return Object.keys(LANGS).map(l => `<link rel="alternate" hreflang="${LANGS[l].href}" href="${pageUrl(l, path)}">`).join("")
    + `<link rel="alternate" hreflang="x-default" href="${pageUrl("hinglish", path)}">`;
}

// ---------- JSON-LD ----------
const ORG_ID = SITE + "/#org", SITE_ID = SITE + "/#website";
export function siteLd(lang) {
  return [
    { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE_ID, name: "DalalRider", alternateName: ["दलाल राइडर", "Dalal Rider"],
      url: SITE + "/", inLanguage: ["en-IN", "hi"], publisher: { "@id": ORG_ID } },
    { "@context": "https://schema.org", "@type": "Organization", "@id": ORG_ID, name: "DalalRider", alternateName: "दलाल राइडर", url: SITE + "/",
      logo: { "@type": "ImageObject", url: SITE + "/icon-512.png", width: 512, height: 512 } },
      // sameAs: add the official social profile URLs here once they exist, e.g. sameAs: ["https://www.instagram.com/<handle>", "https://x.com/<handle>"]
  ];
}
export function videoGameLd(lang, path = "/", extra) {
  return { "@context": "https://schema.org", "@type": "VideoGame", name: "DalalRider", alternateName: "दलाल राइडर", url: pageUrl(lang, path),
    description: t(lang, "misc_meta_desc"), genre: ["Racing", "Casual"], gamePlatform: "Web browser", applicationCategory: "Game",
    operatingSystem: "Any", inLanguage: LANGS[lang].html, image: SITE + "/og.png", playMode: "SinglePlayer", isAccessibleForFree: true,
    publisher: { "@id": ORG_ID }, offers: { "@type": "Offer", price: "0", priceCurrency: "INR" }, ...(extra || {}) };
}
// crumbs: [[label, path], …] starting after Home; last one is the current page
export function breadcrumbLd(lang, crumbs) {
  const all = [["DalalRider", "/"], ...crumbs];
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map(([name, path], i) =>
    ({ "@type": "ListItem", position: i + 1, name: stripTags(name), item: pageUrl(lang, path) })) };
}
export function faqLd(lang, qa) {
  return { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: LANGS[lang].html, mainEntity: qa.map(([q, a]) =>
    ({ "@type": "Question", name: stripTags(q), acceptedAnswer: { "@type": "Answer", text: stripTags(a) } })) };
}
const homeFaq = lang => [1, 2, 3, 4, 5].map(n => [t(lang, "home_faq_q" + n), t(lang, "home_faq_a" + n)]);

// ---------- shared HTML: breadcrumbs + footer ----------
export function crumbsHtml(lang, crumbs) {
  const all = [["DalalRider", "/"], ...crumbs];
  return `<ol>` + all.map(([name, path], i) => i === all.length - 1
    ? `<li><span aria-current="page">${esc(name)}</span></li>` : `<li><a href="${pagePath(lang, path)}">${esc(name)}</a></li>`).join("") + `</ol>`;
}
// crawlable footer for every page (game pages get it swapped into footer#sitefoot; index.html ships the Hinglish copy)
export function footerHtml(lang, path) {
  const a = (href, label, i18n) => `<a href="${pagePath(lang, href)}"${i18n ? ` data-i18n="${i18n}"` : ""}>${label}</a>`;
  const col = (key, links) => `<div><h2 data-i18n="${key}">${esc(t(lang, key))}</h2><ul>${links.map(l => "<li>" + l + "</li>").join("")}</ul></div>`;
  const stocks = Object.entries(STOCKS).map(([s, x]) => a("/ride/" + s, esc(x.name)));
  const games = Object.keys(LANDINGS).map(k => a(LANDINGS[k].path, esc(t(lang, "land_" + k + "_link")), "land_" + k + "_link"))
    .concat(a("/daily", esc(t(lang, "land_daily_link")), "land_daily_link"));
  const more = [a("/", esc(t(lang, "foot_home_link")), "foot_home_link"), a("/faq", esc(t(lang, "foot_faq_link")), "foot_faq_link"),
    a("/seekho", esc(t(lang, "foot_seekho_link")), "foot_seekho_link")];
  const langs = Object.keys(LANGS).map(l => `<a href="${pagePath(l, path)}" hreflang="${LANGS[l].href}" lang="${LANGS[l].html}" data-lang="${l}"${l === lang ? ' aria-current="true"' : ""}>${LANGS[l].label}</a>`);
  return `<nav class="foot-nav" aria-label="${esc(t(lang, "foot_nav_aria"))}" data-i18n-aria="foot_nav_aria">`
    + col("foot_h_stocks", stocks) + col("foot_h_games", games) + col("foot_h_more", more) + col("foot_h_lang", langs)
    + `</nav><p class="foot-note" data-i18n="home_footer">${t(lang, "home_footer")}</p>`;
}

// og image per page: og/<slug>.png for stocks + game landings (scripts/make-og-pages.mjs), og.png elsewhere
export const ogFor = key => SITE + "/og/" + key + ".png";

// rewrite index.html for a page. m = {lang, path, title, desc, intro?, deep?, ld, crumbs?, more?, og?, ogAlt?}
export function rewrite(res, m) {
  const L = LANGS[m.lang], url = pageUrl(m.lang, m.path), tr = m.lang !== "hinglish";
  const set = (sel, attr, val) => [sel, { element: e => e.setAttribute(attr, val) }];
  const ogAlt = m.ogAlt || t(m.lang, "misc_og_image_alt"), og = m.og || SITE + "/og.png";
  const rules = [
    ["html", { element: e => e.setAttribute("lang", L.html) }],
    ["title", { element: e => e.setInnerContent(m.title) }],
    set('meta[name="description"]', "content", m.desc),
    set('meta[property="og:title"]', "content", m.title),
    set('meta[property="og:description"]', "content", m.desc),
    set('meta[property="og:url"]', "content", url),
    set('meta[property="og:locale"]', "content", L.og),
    set('meta[property="og:image"]', "content", og),
    set('meta[property="og:image:alt"]', "content", ogAlt),
    set('meta[name="twitter:title"]', "content", m.title),
    set('meta[name="twitter:description"]', "content", m.desc),
    set('meta[name="twitter:image"]', "content", og),
    set('meta[name="twitter:image:alt"]', "content", ogAlt),
    set('link[rel="canonical"]', "href", url),
    ['link[rel="alternate"][hreflang]', { element: e => e.remove() }],
    ["head", { element: e => {
      e.append(alternates(m.path), { html: true });
      if (m.deep) e.append(`<script>window.__DEEP=${json(m.deep)}</script>`, { html: true });
    } }],
    ['script[type="application/ld+json"]', { element: e => e.setInnerContent(json(m.ld), { html: true }) }],
    ["footer#sitefoot", { element: e => e.setInnerContent(footerHtml(m.lang, m.path), { html: true }) }],
  ];
  if (tr) {
    // server-side translation of the static text the game also translates at runtime (crawlers see the right language)
    rules.push(["[data-i18n]", { element: e => { const k = e.getAttribute("data-i18n"); if (DICT[k]) e.setInnerContent(relink(m.lang, t(m.lang, k)), { html: true }); } }]);   // in-text links keep the language
    rules.push(["[data-i18n-aria]", { element: e => e.setAttribute("aria-label", t(m.lang, e.getAttribute("data-i18n-aria"))) }]);
    // internal links keep the language (the footer is already built for the language)
    rules.push(['#home .wrap a[href^="/"]', { element: e => { const h = e.getAttribute("href"); if (!/^\/(en|hi)(\/|$)/.test(h)) e.setAttribute("href", L.pre + h); } }]);
  }
  if (m.crumbs) rules.push(["nav#crumbs", { element: e => { e.removeAttribute("hidden"); e.setInnerContent(crumbsHtml(m.lang, m.crumbs), { html: true }); } }]);
  if (m.more) rules.push(["section#seo-more", { element: e => { e.removeAttribute("hidden"); e.setInnerContent(m.more, { html: true }); } }]);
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
<a href="${home}">${esc(t(lang, "seo_404_cta"))}</a><p style="margin-top:14px"><a href="${pagePath(lang, "/faq")}" style="background:none;color:#ffb627;padding:0;margin:0">${esc(t(lang, "foot_faq_link"))}</a> · <a href="${pagePath(lang, "/seekho")}" style="background:none;color:#ffb627;padding:0;margin:0">${esc(t(lang, "foot_seekho_link"))}</a></p></main></body></html>`, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
}

// related-links block for game pages (rendered into section#seo-more)
const linkList = (lang, items) => items.map(([path, label]) => `<a href="${pagePath(lang, path)}">${esc(label)}</a>`).join(" · ");
const termName = (lang, k) => p(lang, PAGES.terms[k].name);
function relatedHtml(lang, groups) {
  return `<h2>${esc(p(lang, PAGES.ui.related))}</h2>` + groups.map(([lead, items]) => `<p class="stocks"><span>${esc(lead)}</span> ${linkList(lang, items)}</p>`).join("");
}
const gameLinks = (lang, except) => Object.keys(LANDINGS).filter(k => k !== except).map(k => [LANDINGS[k].path, t(lang, "land_" + k + "_link")]);
const learnLinks = (lang, keys) => keys.map(k => ["/seekho/" + k, termName(lang, k)]).concat([["/seekho", p(lang, PAGES.ui.seekho_name)], ["/faq", t(lang, "foot_faq_link")]]);

// ---------- page handlers (route files just pick the language) ----------
export const homeHandler = lang => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  return rewrite(page, { lang, path: "/", title: t(lang, "misc_page_title"), desc: t(lang, "misc_meta_desc"),
    ld: [...siteLd(lang), videoGameLd(lang), faqLd(lang, homeFaq(lang))] });
};

export const dailyHandler = lang => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  const title = t(lang, "seo_daily_title"), crumbs = [[t(lang, "land_daily_link"), "/daily"]];
  const more = relatedHtml(lang, [[t(lang, "land_links_lead"), Object.entries(STOCKS).map(([s, x]) => ["/ride/" + s, x.name])],
    [t(lang, "land_more_lead"), gameLinks(lang)], [p(lang, PAGES.ui.stock_related_learn), learnLinks(lang, ["gap-up-gap-down", "p-and-l"])]]);
  return rewrite(page, { lang, path: "/daily", title, desc: t(lang, "seo_daily_desc"), crumbs, more,
    intro: `<h1>${esc(t(lang, "seo_daily_h1"))}</h1>\n<p>${esc(t(lang, "seo_daily_intro"))}</p>`,
    ld: [...siteLd(lang), videoGameLd(lang, "/daily", { headline: title.replace(/ · DalalRider$/, ""), description: t(lang, "seo_daily_desc") }), breadcrumbLd(lang, crumbs)],
    deep: { daily: 1, title: Object.fromEntries(Object.keys(LANGS).map(l => [l, t(l, "seo_daily_title")])) } });
};

// which Seekho words to suggest on a stock page: the ones its chart shows best
const STOCK_TERMS = { nifty: ["nifty-50", "bull-bear"], default: ["gap-up-gap-down", "volatility", "all-time-high"] };

// 3–4 questions answered from the live 1Y chart (FAQPage JSON-LD + visible Q&A)
function stockFaq(lang, s, f) {
  const Q = PAGES.stockfaq, inr = !s.idx, v = {
    sym: s.sym, name: s.name, chg: pct(f.chg), p0: fmt(f.first[1], inr), d0: day(f.first[0], lang), p1: fmt(f.last[1], inr), d1: day(f.last[0], lang),
    up: pct(f.up.pct), upd: day(f.up.t, lang), dn: pct(f.dn.pct), dnd: day(f.dn.t, lang),
    hi: fmt(f.hi[1], inr), hid: day(f.hi[0], lang), lo: fmt(f.lo[1], inr), lod: day(f.lo[0], lang) };
  return ["move", "up", "dn", "range"].map(k => [p(lang, Q["q_" + k], v), p(lang, Q["a_" + k], v)]);
}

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
  const crumbs = [[s.name, "/ride/" + slug]];
  const qa = f ? stockFaq(lang, s, f) : [];
  const faqHtml = qa.length ? `<h2>${esc(p(lang, PAGES.ui.stock_faq_h, v))}</h2><div class="faq">` + qa.map(([q, a]) =>
    `<details open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("") + `</div>` : "";
  const others = Object.entries(STOCKS).filter(([k]) => k !== slug).map(([k, x]) => ["/ride/" + k, x.name]);
  const games = gameLinks(lang).map(([path, label]) => [path, path === LANDINGS.bike.path ? t(lang, "land_bike_link_alt") : label]);
  const more = faqHtml + relatedHtml(lang, [[p(lang, PAGES.ui.stock_related_stocks), others], [t(lang, "land_more_lead"), games.concat([["/daily", t(lang, "land_daily_link")]])],
    [p(lang, PAGES.ui.stock_related_learn), learnLinks(lang, STOCK_TERMS[slug] || STOCK_TERMS.default)]]);
  const ld = [...siteLd(lang), videoGameLd(lang, "/ride/" + slug, { headline: title.replace(/ · DalalRider$/, ""), description: desc, image: ogFor(slug) }),
    breadcrumbLd(lang, crumbs)];
  if (qa.length) ld.push(faqLd(lang, qa));
  return rewrite(page, { lang, path: "/ride/" + slug, title, desc, intro, crumbs, more, ld, deep: { sym: slug, period: "1Y" },
    og: ogFor(slug), ogAlt: t(lang, "seo_og_alt_stock", v) });
};

export const landingHandler = (lang, key) => async ({ request, env }) => {
  const page = await indexHtml(env, request);
  if (!page.ok) return page;
  const P = LANDINGS[key], k = "land_" + key;
  const title = t(lang, k + "_title"), desc = t(lang, k + "_desc");
  const a = (href, label) => `<a href="${pagePath(lang, href)}">${esc(label)}</a>`;
  const stocks = Object.entries(STOCKS).map(([slug, s]) => a("/ride/" + slug, s.name)).join(" · ");
  const more = Object.keys(LANDINGS).filter(x => x !== key).map(x => a(LANDINGS[x].path, t(lang, "land_" + x + "_link")))
    .concat(a("/daily", t(lang, "land_daily_link"))).join(" · ");
  const intro = `<h1>${esc(t(lang, k + "_h1"))}</h1>\n` + [1, 2, 3].map(n => `<p>${esc(t(lang, k + "_p" + n))}</p>`).join("\n")
    + `\n<p class="links">${esc(t(lang, "land_links_lead"))} ${stocks}</p>\n<p class="links">${esc(t(lang, "land_more_lead"))} ${more}</p>`;
  const crumbs = [[t(lang, k + "_link"), P.path]];
  // per-vehicle guide + FAQ (i18n/pages.json → landing.<key>), below the board
  const X = (PAGES.landing || {})[key] || {};
  const guide = (X.sections || []).map(x => `<h2>${esc(p(lang, x.h))}</h2><p>${esc(p(lang, x.p))}</p>`).join("");
  const qa = (X.faq || []).map(x => [p(lang, x.q), p(lang, x.a)]);
  const faqHtml = qa.length ? `<h2>${esc(p(lang, X.faq_h))}</h2><div class="faq">` + qa.map(([q, a]) =>
    `<details open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("") + `</div>` : "";
  const related = guide + faqHtml + relatedHtml(lang, [[p(lang, PAGES.ui.stock_related_learn), learnLinks(lang, key === "market" ? ["nifty-50", "bull-bear", "p-and-l"] : ["gap-up-gap-down", "stop-loss", "hodl"])]]);
  const vg = { headline: title.replace(/ · DalalRider$/, ""), description: desc, image: ogFor(P.path.slice(1)) };
  if (X.ld) Object.assign(vg, { name: p(lang, X.ld.name), alternateName: ["DalalRider", "दलाल राइडर", ...X.ld.alt], keywords: X.ld.keywords, genre: X.ld.genre });
  const ld = [...siteLd(lang), videoGameLd(lang, P.path, vg), breadcrumbLd(lang, crumbs)];
  if (qa.length) ld.push(faqLd(lang, qa));
  const deep = { ...P.deep, land: key, title: Object.fromEntries(Object.keys(LANGS).map(l => [l, t(l, k + "_title")])) };
  return rewrite(page, { lang, path: P.path, title, desc, intro, deep, ld, crumbs, more: related,
    og: ogFor(P.path.slice(1)), ogAlt: DICT[k + "_og_alt"] ? t(lang, k + "_og_alt") : t(lang, "seo_og_alt_land", { what: t(lang, k + "_link") }) });
};
