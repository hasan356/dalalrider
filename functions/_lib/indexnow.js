// IndexNow (Bing, Yandex, Seznam, Naver…; shared across engines via api.indexnow.org): tell search engines which URLs changed.
// The key is public by design; the key file /44582e87277ca5d8bb954b5ba572044c.txt at the site root proves we own the host.
import { SITE, HOST } from "./urls.js";

export const INDEXNOW_KEY = "44582e87277ca5d8bb954b5ba572044c";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

// POST body for up to 10,000 URLs on this host
export const indexNowBody = urls => ({ host: HOST, key: INDEXNOW_KEY, keyLocation: SITE + "/" + INDEXNOW_KEY + ".txt", urlList: urls });

// ping IndexNow; returns {status, ok}. 200/202 = accepted (202: key still being validated)
export async function pingIndexNow(urls, endpoint = INDEXNOW_ENDPOINT) {
  const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(indexNowBody(urls)) });
  return { status: r.status, ok: r.status === 200 || r.status === 202, text: await r.text().catch(() => "") };
}
