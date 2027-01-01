// Every indexable page of the site in one place: used by the SEO pages (links, hreflang), /sitemap.xml,
// the footer, and scripts/indexnow.mjs (plain ESM, no Workers globals, so Node can import it too).
import PAGES from "./pages.js";

export const SITE = "https://dalalrider.in";
export const HOST = "dalalrider.in";
// Date the hand-written pages (FAQ, Seekho, game landings) last changed: bump when their copy changes.
export const CONTENT_DATE = "2027-01-01";

export const LANGS = {
  hinglish: { i: 0, pre: "", html: "en-IN", og: "en_IN", href: "en-IN", label: "Hinglish" },
  en:       { i: 1, pre: "/en", html: "en-IN", og: "en_GB", href: "en", label: "English" },
  hi:       { i: 2, pre: "/hi", html: "hi", og: "hi_IN", href: "hi", label: "हिंदी" },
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
// search-phrase landing pages: vehicle preselected on home, or today's Daily Ride (market)
export const LANDINGS = {
  bike:   { path: "/bike-rider-game",    deep: { veh: "bike" } },
  auto:   { path: "/auto-rickshaw-game", deep: { veh: "auto" } },
  cycle:  { path: "/cycle-game",         deep: { veh: "cycle" } },
  market: { path: "/stock-market-game",  deep: { daily: 1 } },
};
// other search phrasings of a landing page: 301 to the canonical path (never in the sitemap or links)
export const ALIASES = { "/bike-riding-game": "/bike-rider-game", "/bike-game": "/bike-rider-game" };
export const TERMS = Object.keys(PAGES.terms);

// absolute URL of a page (path in its language-less Hinglish form) in one language
export const pageUrl = (lang, path) => SITE + (LANGS[lang].pre ? LANGS[lang].pre + (path === "/" ? "/" : path) : path);
// same, site-relative (for links)
export const pagePath = (lang, path) => (LANGS[lang].pre ? LANGS[lang].pre + (path === "/" ? "/" : path) : path);

// every indexable page (Hinglish path). fresh = content built from the daily chart data (lastmod = today)
export function allPages() {
  return [
    { path: "/", fresh: true, pri: 1.0, freq: "daily" },
    { path: "/daily", fresh: true, pri: 0.9, freq: "daily" },
    ...Object.keys(STOCKS).map(s => ({ path: "/ride/" + s, fresh: true, pri: 0.8, freq: "daily" })),
    ...Object.entries(LANDINGS).map(([k, l]) => ({ path: l.path, fresh: k === "market", pri: 0.8, freq: k === "market" ? "daily" : "weekly" })),
    { path: "/faq", fresh: false, pri: 0.6, freq: "monthly" },
    { path: "/seekho", fresh: false, pri: 0.6, freq: "monthly" },
    ...TERMS.map(t => ({ path: "/seekho/" + t, fresh: false, pri: 0.5, freq: "monthly" })),
  ];
}
export const allUrls = () => allPages().flatMap(p => Object.keys(LANGS).map(l => pageUrl(l, p.path)));

// a path the site serves as a page (any language prefix, lowercase, no trailing slash except the language roots)
const PAGE_RE = new RegExp("^(/(en|hi))?(/|/daily|/faq|/seekho|/seekho/(" + TERMS.join("|") + ")|/ride/(" + Object.keys(STOCKS).join("|") + ")|"
  + Object.values(LANDINGS).map(l => l.path).join("|") + ")$");
export const isPagePath = p => PAGE_RE.test(p);
