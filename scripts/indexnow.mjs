// node scripts/indexnow.mjs [--dry-run] [url …]
// After a deploy: tells IndexNow engines (Bing, Yandex, Seznam, Naver…) about every page in all 3 languages
// (the list comes from functions/_lib/urls.js, same as /sitemap.xml), or only the URLs given.
// First checks that the key file is live on the site, since engines reject pings they can't verify.
import { allUrls } from "../functions/_lib/urls.js";
import { INDEXNOW_KEY, indexNowBody, pingIndexNow } from "../functions/_lib/indexnow.js";

const args = process.argv.slice(2), dry = args.includes("--dry-run");
const urls = args.filter(a => /^https:\/\//.test(a));
const list = urls.length ? urls : allUrls();
const body = indexNowBody(list);
console.log(`IndexNow: ${list.length} URLs, key file ${body.keyLocation}`);
if (dry) { console.log(JSON.stringify(body, null, 2)); process.exit(0); }

const k = await fetch(body.keyLocation).then(r => (r.ok ? r.text() : "")).catch(() => "");
if (k.trim() !== INDEXNOW_KEY) { console.error("Key file is not live yet (deploy first): " + body.keyLocation); process.exit(1); }
const r = await pingIndexNow(list);
console.log(`→ HTTP ${r.status} ${r.ok ? "accepted" : "rejected"} ${r.text.slice(0, 200)}`);
process.exit(r.ok ? 0 : 1);
