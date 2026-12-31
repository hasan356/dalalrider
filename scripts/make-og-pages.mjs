// node scripts/make-og-pages.mjs → og/<slug>.png (1200×630) for the 12 stock pages + og/<landing>.png for the 4 game pages.
// Each one is a real ride moment on that page's chart (live 1Y closes from dalalrider.in when reachable, else the game's
// demo series) rendered by the game itself in headless Chrome, with a sign naming the stock / game. Screenshots are
// reduced to a 256-colour palette PNG here (no dependencies) so each file stays well under 150 KB.
// Needs Google Chrome (CHROME=/path to override) and Node 22+. DATA=http://localhost:8788 to read charts from wrangler.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { STOCKS, LANDINGS } from "../functions/_lib/urls.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const DATA = process.env.DATA || "https://dalalrider.in";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dr-ogp-"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.join(root, "og"), { recursive: true });

async function series(y) {
  try {
    const j = await (await fetch(`${DATA}/api/chart?s=${encodeURIComponent(y)}`)).json();
    const r = j.chart.result[0], dates = [], prices = [];
    r.timestamp.forEach((t, i) => { const c = r.indicators.quote[0].close[i]; if (c != null) { prices.push(+c); dates.push(new Date(t * 1000).toISOString().slice(0, 10)); } });
    return prices.length > 40 ? { dates, prices, live: true } : null;
  } catch { return null; }
}

// jobs: [file, yahoo symbol, vehicle, big title, sub line]
const VEH = ["bike", "auto", "cycle"];
const jobs = Object.entries(STOCKS).map(([slug, s], i) => [slug, s.y, VEH[i % 3], s.name, s.idx ? "Index ka chart = race track" : "1 saal ka chart = race track"]);
const LAND = { bike: ["Bike Rider Game", "^NSEI", "bike"], auto: ["Auto Rickshaw Game", "RELIANCE.NS", "auto"], cycle: ["Cycle Game", "INFY.NS", "cycle"], market: ["Stock Market Game", "HDFCBANK.NS", "bike"] };
for (const [k, l] of Object.entries(LANDINGS)) jobs.push([l.path.slice(1), LAND[k][1], LAND[k][2], LAND[k][0], "Real NIFTY 50 charts pe ride"]);

const page = (sym, veh, title, sub, live) => {
  const fs_ = title.length > 14 ? Math.max(58, Math.round(92 * 14 / title.length)) : 92;
  const e = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const scene = `<style>#og-sign{position:fixed;right:36px;top:30px;z-index:99;max-width:560px;text-align:right;padding:18px 26px 22px;border-radius:22px;
  background:rgba(21,14,54,.78);border:3px solid #3a2d7a;font-family:"Rozha One",Georgia,serif;color:#ffb627;text-shadow:4px 4px 0 #ff4f9a;font-size:${fs_}px;line-height:1.02}
  #og-sign em{display:block;font:800 28px "Baloo 2",system-ui,sans-serif;font-style:normal;color:#fff4e0;text-shadow:none;margin-bottom:6px;letter-spacing:.02em}
  #og-sign small{display:block;font:800 36px "Baloo 2",system-ui,sans-serif;color:#fff4e0;text-shadow:none;margin-top:10px}
  #og-sign i{display:inline-block;margin-top:14px;font:700 22px "Baloo 2",system-ui,sans-serif;font-style:normal;background:#2fd18b;color:#1a1240;padding:4px 14px;border-radius:999px;text-shadow:none}
  #prog,#hud-tl,#hud-tr,#jeb,#toast,#touch,#pause,#tut,.chal{display:none!important}</style>
<div id="og-sign"><em>DalalRider</em>${e(title)}<small>${e(sub)}</small><i>dalalrider.in · free browser game</i></div>
<script>
window.__OG_LIVE=${JSON.stringify(live)};
addEventListener("load",()=>setTimeout(()=>{
  for(const x of SYMBOLS)if(!DATA[x.y])DATA[x.y]=simSeries(x);
  if(window.__OG_LIVE)DATA[${JSON.stringify(sym)}]=window.__OG_LIVE;
  lsSet("dr_tut","1");lsSet("dr_rot","1");setRideMode("aaram");setVehicle(${JSON.stringify(veh)});
  quickPlay(SYMBOLS.find(s=>s.y===${JSON.stringify(sym)}),"1Y","free");countT=0;clearToast();
  // try the biggest GAP UP kickers first; keep the first take-off that is still clean and airborne ~0.6s later
  const F=(terrain.feats||[]).filter(f=>f.type==="up").sort((a,b)=>b.amp-a.amp).slice(0,6);if(!F.length)F.push({x0:terrain.length*0.4});
  let t=performance.now();const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
  const step=()=>{t+=1000/60;loop(t);};   // drive the sim synchronously (rAF stubbed so loops don't pile up)
  for(const f of F){
    resetBike(Math.max(3.5*terrain.seg,f.x0-terrain.seg*1.6));keys.ArrowUp=true;keys.ShiftLeft=true;let n=0;
    while(n<600&&(bike.onGround||bike.airT<0.22)){step();n++;}
    keys.ArrowUp=keys.ShiftLeft=false;let i=0;for(;i<36&&!bike.onGround&&!(bike.crashT>0);i++)step();
    if(i===36&&!(bike.crashT>0)&&Math.abs(Math.sin(bike.a))<0.75)break;
  }
  terrain.ins=[];   // no hoardings: the sign panel owns the top right
  window.requestAnimationFrame=raf;paused=true;clearToast();window.__OG_READY=1;
},300));
</script>`;
  return fs.readFileSync(path.join(root, "index.html"), "utf8").replace("</body>", scene + "</body>");
};

// ---- PNG: decode Chrome's RGB(A) screenshot, median-cut to 256 colours, write an indexed PNG ----
function decodePng(buf) {
  let o = 8, w, h, ct, idat = [];
  while (o < buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString("ascii", o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + len);
    if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); ct = d[9]; if (d[8] !== 8 || d[12]) throw new Error("unsupported png"); }
    else if (type === "IDAT") idat.push(d);
    o += 12 + len;
  }
  const bpp = ct === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(w * h * 3);
  let prev = Buffer.alloc(stride), cur = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = v & 255;
    }
    for (let x = 0; x < w; x++) { px[(y * w + x) * 3] = cur[x * bpp]; px[(y * w + x) * 3 + 1] = cur[x * bpp + 1]; px[(y * w + x) * 3 + 2] = cur[x * bpp + 2]; }
    [prev, cur] = [cur, prev];
  }
  return { w, h, px };
}
function quantize(px, n = 256) {
  const hist = new Uint32Array(32768);
  for (let i = 0; i < px.length; i += 3) hist[((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3)]++;
  const cols = []; for (let k = 0; k < 32768; k++) if (hist[k]) cols.push(k);
  const ch = (k, c) => (k >> (10 - 5 * c)) & 31;
  let boxes = [cols];
  while (boxes.length < n) {
    let bi = -1, best = 0, bc = 0;
    boxes.forEach((b, i) => { if (b.length < 2) return; for (let c = 0; c < 3; c++) { let lo = 31, hi = 0, cnt = 0;
      for (const k of b) { const v = ch(k, c); if (v < lo) lo = v; if (v > hi) hi = v; cnt += hist[k]; }
      const score = (hi - lo) * Math.sqrt(cnt); if (score > best) { best = score; bi = i; bc = c; } } });
    if (bi < 0) break;
    const b = boxes[bi].sort((x, y) => ch(x, bc) - ch(y, bc)); let tot = 0; for (const k of b) tot += hist[k];
    let acc = 0, cut = 1; for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; if (acc >= tot / 2) { cut = i + 1; break; } }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const pal = [], map = new Uint8Array(32768);
  boxes.forEach((b, i) => { let r = 0, g = 0, bl = 0, c = 0; for (const k of b) { const h = hist[k]; r += ch(k, 0) * h; g += ch(k, 1) * h; bl += ch(k, 2) * h; c += h; }
    pal.push([Math.round(r / c * 255 / 31), Math.round(g / c * 255 / 31), Math.round(bl / c * 255 / 31)]); for (const k of b) map[k] = i; });
  const idx = new Uint8Array(px.length / 3);
  for (let i = 0, j = 0; i < px.length; i += 3, j++) idx[j] = map[((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3)];
  return { pal, idx };
}
function encodeIndexed(w, h, pal, idx) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => { const t = Buffer.from(type, "ascii"), len = Buffer.alloc(4), cr = Buffer.alloc(4);
    len.writeUInt32BE(data.length); cr.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, cr]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 3;
  const raw = Buffer.alloc((w + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w + 1)] = 0; raw.set(idx.subarray(y * w, (y + 1) * w), y * (w + 1) + 1); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", Buffer.from(pal.flat())),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9, memLevel: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// ---- minimal CDP: one headless Chrome, screenshot each page once it says it's ready ----
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ["--headless=new", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, "prof")}`, "about:blank"], { stdio: "ignore" });
let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || {}); pend.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
async function shot(url) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send("Page.navigate", { url }, sessionId);
  for (let i = 0; i < 150; i++) {
    const r = await send("Runtime.evaluate", { expression: "window.__OG_READY===1&&document.fonts.status==='loaded'", returnByValue: true }, sessionId);
    if (r.result && r.result.value) break; await sleep(100);
  }
  await sleep(600);
  const r = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  await send("Target.closeTarget", { targetId });
  return Buffer.from(r.data, "base64");
}
try {
  const cache = {};
  for (const [file, sym, veh, title, sub] of jobs) {
    cache[sym] = cache[sym] === undefined ? await series(sym) : cache[sym];
    const f = path.join(tmp, file + ".html"); fs.writeFileSync(f, page(sym, veh, title, sub, cache[sym]));
    const { w, h, px } = decodePng(await shot("file://" + f));
    const { pal, idx } = quantize(px);
    const out = encodeIndexed(w, h, pal, idx);
    fs.writeFileSync(path.join(root, "og", file + ".png"), out);
    console.log(`og/${file}.png ${w}×${h} ${(out.length / 1024).toFixed(0)} KB ${cache[sym] ? "live" : "demo"} ${veh}`);
  }
} finally { ws.close(); chrome.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
