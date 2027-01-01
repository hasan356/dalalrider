// Standalone, lightweight content pages (no game bundle): /faq, /seekho, /seekho/<term>, each also under /en/ and /hi/.
// Copy lives in i18n/pages.json (→ pages.js). Same look as the game, same footer + breadcrumbs as the game pages.
import PAGES from "./pages.js";
import { SITE, LANGS, STOCKS, TERMS, pageUrl, pagePath } from "./urls.js";
import { esc, stripTags, t, p, relink, alternates, siteLd, breadcrumbLd, faqLd, crumbsHtml, footerHtml, notFound } from "./seo.js";

const U = PAGES.ui;
const json = v => JSON.stringify(v).replace(/</g, "\\u003c");
const FONT_CSS = "https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Rozha+One&display=swap";

const CSS = `:root{--bg:#1a1240;--card:#241a57;--line:#3a2d7a;--ink:#fff4e0;--dim:#b9b0e4;--deep:#150e36;--pink:#ff4f9a;--gold:#ffb627;--bull:#2fd18b;
--display:"Rozha One",Georgia,serif;--body:"Baloo 2",system-ui,sans-serif}
*{margin:0;padding:0;box-sizing:border-box}html{background:var(--bg);color:var(--ink);font:17px/1.55 var(--body);-webkit-text-size-adjust:100%}
a{color:var(--gold)}a:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.skip{position:absolute;left:-999px;top:8px;background:var(--gold);color:var(--bg);padding:8px 14px;border-radius:10px;z-index:9}.skip:focus{left:8px}
.wrap{max-width:820px;margin:0 auto;padding:0 18px}
header{border-bottom:2px solid var(--line);background:var(--deep)}header .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:60px;flex-wrap:wrap}
.brand{font:400 26px var(--display);color:var(--gold);text-decoration:none;text-shadow:2px 2px 0 var(--pink)}
.langs{display:flex;gap:4px}.langs a{color:var(--dim);text-decoration:none;font-weight:700;font-size:14px;padding:8px 10px;border-radius:999px;min-height:44px;display:inline-flex;align-items:center}
.langs a[aria-current]{background:var(--gold);color:var(--bg)}
#crumbs ol{display:flex;flex-wrap:wrap;gap:4px 8px;list-style:none;font-size:14px;color:var(--dim);padding:14px 0 0}
#crumbs li+li::before{content:"›";margin-right:8px}#crumbs a{color:var(--dim);display:inline-block;padding:6px 0}
main{padding:12px 0 30px}h1{font:400 clamp(30px,6vw,44px)/1.12 var(--display);color:var(--gold);margin:8px 0 12px}
h2{font:400 clamp(22px,4vw,28px)/1.2 var(--display);margin:28px 0 8px}.lead{font-size:18.5px;color:var(--ink)}
p{margin:0 0 10px}.dim{color:var(--dim)}
.qa{background:var(--card);border:2px solid var(--line);border-radius:16px;padding:14px 18px;margin:14px 0}
.qa h2{font:800 19px/1.3 var(--body);margin:0 0 6px;color:var(--ink)}.qa p{margin:0;color:#e9e1ff}
.meme{border-left:4px solid var(--pink);background:var(--deep);padding:10px 14px;border-radius:0 12px 12px 0;margin:16px 0;font-weight:700}
.note{background:var(--deep);border:2px dashed var(--line);border-radius:14px;padding:12px 16px;margin:22px 0;font-size:15.5px;color:var(--dim)}
.cta{display:inline-flex;align-items:center;min-height:48px;background:var(--gold);color:var(--bg);font-weight:800;text-decoration:none;padding:10px 20px;border-radius:14px;box-shadow:4px 4px 0 var(--pink);margin:8px 12px 8px 0}
.cta.alt{background:transparent;color:var(--ink);border:2px solid var(--line);box-shadow:none}
.cards{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin:18px 0}
.cards a{display:block;height:100%;background:var(--card);border:2px solid var(--line);border-radius:16px;padding:14px 16px;text-decoration:none;color:var(--ink)}
.cards a:hover{border-color:var(--gold)}.cards b{display:block;font:400 22px/1.2 var(--display);color:var(--gold);margin-bottom:4px}.cards span{font-size:15px;color:var(--dim)}
.chips{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:10px 0}.chips a{display:inline-block;background:var(--card);border:2px solid var(--line);border-radius:999px;padding:8px 14px;text-decoration:none;color:var(--ink);font-weight:700;font-size:15px}
footer{border-top:2px solid var(--line);background:var(--deep);margin-top:20px;padding:26px 0 40px}
.foot-nav{max-width:1080px;margin:0 auto;padding:0 18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:18px}
.foot-nav h2{font:800 14px var(--body);letter-spacing:.06em;text-transform:uppercase;color:var(--dim);margin:0 0 6px}
.foot-nav ul{list-style:none}.foot-nav a{color:var(--ink);text-decoration:none;display:inline-block;padding:5px 0;font-size:15.5px}.foot-nav a:hover{color:var(--gold)}
.foot-note{text-align:center;color:var(--dim);font-size:15px;margin:22px 0 0;padding:0 18px}`;

// full HTML document for a content page. m = {lang, path, title, desc, h1, body, crumbs, ld}
function page(m) {
  const L = LANGS[m.lang], url = pageUrl(m.lang, m.path);
  const langs = Object.keys(LANGS).map(l => `<a href="${pagePath(l, m.path)}" hreflang="${LANGS[l].href}" lang="${LANGS[l].html}"${l === m.lang ? ' aria-current="true"' : ""}>${LANGS[l].label}</a>`).join("");
  const html = `<!DOCTYPE html>
<html lang="${L.html}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.desc)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta name="theme-color" content="#1a1240">
<link rel="canonical" href="${url}">
${alternates(m.path)}
<meta property="og:type" content="article"><meta property="og:site_name" content="DalalRider">
<meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.desc)}">
<meta property="og:url" content="${url}"><meta property="og:locale" content="${L.og}">
<meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(t(m.lang, "misc_og_image_alt"))}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(m.title)}">
<meta name="twitter:description" content="${esc(m.desc)}"><meta name="twitter:image" content="${SITE}/og.png">
<meta name="twitter:image:alt" content="${esc(t(m.lang, "misc_og_image_alt"))}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" href="https://fonts.gstatic.com/s/rozhaone/v17/AlZy_zVFtYP12Zncg2kRcn35fh4Dog.woff2" as="font" type="font/woff2" crossorigin>
<link href="${FONT_CSS}" rel="stylesheet">
<style>${CSS}</style>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XP0ZJ4X43R"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-XP0ZJ4X43R');</script>
<script type="application/ld+json">${json(m.ld)}</script>
</head>
<body>
<a class="skip" href="#main">${esc(p(m.lang, U.skip))}</a>
<header><div class="wrap"><a class="brand" href="${pagePath(m.lang, "/")}">DalalRider</a><nav class="langs" aria-label="${esc(t(m.lang, "misc_lang_label"))}">${langs}</nav></div></header>
<div class="wrap"><nav id="crumbs" aria-label="${esc(t(m.lang, "crumb_aria"))}">${crumbsHtml(m.lang, m.crumbs)}</nav>
<main id="main">
<h1>${esc(m.h1)}</h1>
${m.body}
</main></div>
<footer id="sitefoot">${footerHtml(m.lang, m.path)}</footer>
</body>
</html>`;
  return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "content-language": L.html,
    "cache-control": "public, max-age=600, s-maxage=3600" } });
}

const ctas = lang => `<p><a class="cta" href="${pagePath(lang, "/")}">${esc(p(lang, U.play_cta))}</a><a class="cta alt" href="${pagePath(lang, "/daily")}">${esc(p(lang, U.daily_cta))}</a></p>`;

export const faqHandler = lang => async () => {
  const qa = PAGES.faq.map(x => [p(lang, x.q), p(lang, x.a)]);
  const body = `<p class="lead">${esc(p(lang, U.faq_lead))}</p>\n`
    + qa.map(([q, a], i) => `<section class="qa" id="${PAGES.faq[i].id}"><h2>${esc(q)}</h2><p>${relink(lang, a)}</p></section>`).join("\n")
    + `\n${ctas(lang)}<p class="note">${esc(p(lang, U.faq_disclaimer))}</p>`;
  const crumbs = [[t(lang, "foot_faq_link"), "/faq"]];
  return page({ lang, path: "/faq", title: p(lang, U.faq_title), desc: p(lang, U.faq_desc), h1: p(lang, U.faq_h1), body, crumbs,
    ld: [...siteLd(lang), breadcrumbLd(lang, crumbs), faqLd(lang, qa)] });
};

const termSetLd = lang => ({ "@type": "DefinedTermSet", "@id": pageUrl(lang, "/seekho") + "#set", name: p(lang, U.seekho_set_name), url: pageUrl(lang, "/seekho"), inLanguage: LANGS[lang].html });
// card blurb: the definition's first whole sentence (two if the first is very short); never cut at a colon
const firstSentence = s => { const m = String(s).match(/^.{60,}?[.।!?](?=\s|$)/) || String(s).match(/^.+?[.।!?](?=\s|$)/);
  return (m ? m[0] : String(s)).trim().replace(/\s*[:;,]$/, "."); };

export const seekhoHandler = lang => async () => {
  const cards = TERMS.map(k => { const T = PAGES.terms[k];
    return `<li><a href="${pagePath(lang, "/seekho/" + k)}"><b>${esc(p(lang, T.name))}</b><span>${esc(firstSentence(p(lang, T.def)))}</span></a></li>`; }).join("");
  const body = `<p class="lead">${esc(p(lang, U.seekho_lead))}</p>\n<ul class="cards">${cards}</ul>\n${ctas(lang)}<p class="note">${esc(p(lang, U.disclaimer))}</p>`;
  const crumbs = [[p(lang, U.seekho_name), "/seekho"]];
  const set = { "@context": "https://schema.org", ...termSetLd(lang), description: p(lang, U.seekho_desc),
    hasDefinedTerm: TERMS.map(k => ({ "@type": "DefinedTerm", name: p(lang, PAGES.terms[k].name), termCode: k, url: pageUrl(lang, "/seekho/" + k),
      description: firstSentence(p(lang, PAGES.terms[k].def)) })) };
  return page({ lang, path: "/seekho", title: p(lang, U.seekho_title), desc: p(lang, U.seekho_desc), h1: p(lang, U.seekho_h1), body, crumbs,
    ld: [...siteLd(lang), breadcrumbLd(lang, crumbs), set] });
};

export const termHandler = lang => async ({ params }) => {
  const k = String(params.term || "").toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(PAGES.terms, k)) return notFound(lang);
  const T = PAGES.terms[k], name = p(lang, T.name), ride = STOCKS[T.ride];
  const others = TERMS.filter(x => x !== k).map(x => `<li><a href="${pagePath(lang, "/seekho/" + x)}">${esc(p(lang, PAGES.terms[x].name))}</a></li>`).join("");
  const body = `<h2>${esc(p(lang, U.term_h_def))}</h2>\n<p>${esc(p(lang, T.def))}</p>\n`
    + `<h2>${esc(p(lang, U.term_h_game))}</h2>\n<p>${esc(p(lang, T.game))}</p>\n`
    + `<p><a class="cta" href="${pagePath(lang, "/ride/" + T.ride)}">${esc(p(lang, U.term_ride_cta, { name: ride.name }))} 🏍️</a></p>\n`
    + `<h2>${esc(p(lang, U.term_h_ex))}</h2>\n<p>${esc(p(lang, T.ex))}</p>\n`
    + `<p class="meme">${esc(p(lang, T.meme))}</p>\n<p class="note">${esc(p(lang, U.disclaimer))}</p>\n`
    + `<h2>${esc(p(lang, U.term_more))}</h2>\n<ul class="chips">${others}</ul>\n`
    + `<p class="dim"><a href="${pagePath(lang, "/faq")}">${esc(t(lang, "foot_faq_link"))}</a> · <a href="${pagePath(lang, "/daily")}">${esc(p(lang, U.daily_cta))}</a></p>`;
  const crumbs = [[p(lang, U.seekho_name), "/seekho"], [name, "/seekho/" + k]];
  const term = { "@context": "https://schema.org", "@type": "DefinedTerm", "@id": pageUrl(lang, "/seekho/" + k) + "#term", name, termCode: k,
    description: stripTags(p(lang, T.def)), url: pageUrl(lang, "/seekho/" + k), inLanguage: LANGS[lang].html, inDefinedTermSet: termSetLd(lang) };
  if (lang === "hi" && T.name.en !== name) term.alternateName = T.name.en;
  return page({ lang, path: "/seekho/" + k, title: p(lang, T.title), desc: p(lang, T.desc), h1: p(lang, T.h1), body, crumbs,
    ld: [...siteLd(lang), breadcrumbLd(lang, crumbs), term] });
};
