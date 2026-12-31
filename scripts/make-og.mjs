// node scripts/make-og.mjs → og.png (1200×630), apple-touch-icon.png (180), icon-512.png
// Renders a real ride moment (auto mid-air off a GAP UP kicker over the RELIANCE refinery scenery) in headless
// Chrome, plus the DalalRider sign (hoardings that would be clipped at the frame edge are dropped). Uses the live chart from dalalrider.in when reachable, else the game's demo series.
// Needs Google Chrome installed (CHROME=/path to override) and Node 22+ (global fetch + WebSocket).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "dr-og-"));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SYM = "RELIANCE.NS";

let live = null;
try { live = await (await fetch(`https://dalalrider.in/api/chart?s=${encodeURIComponent(SYM)}`)).json(); } catch {}
const liveSeries = (() => {
  const r = live && live.chart && live.chart.result && live.chart.result[0]; if (!r) return null;
  const dates = [], prices = [];
  r.timestamp.forEach((t, i) => { const c = r.indicators.quote[0].close[i]; if (c != null) { prices.push(+c); dates.push(new Date(t * 1000).toISOString().slice(0, 10)); } });
  return prices.length > 40 ? { dates, prices, live: true } : null;
})();

const scene = `<style>#og-sign{position:fixed;left:44px;top:34px;z-index:99;font-family:"Rozha One",Georgia,serif;color:#ffb627;
  text-shadow:4px 4px 0 #ff4f9a;font-size:92px;line-height:1}#og-sign small{display:block;font-family:"Baloo 2",system-ui,sans-serif;
  font-weight:800;font-size:44px;color:#fff4e0;text-shadow:0 3px 12px #1a1240;margin-top:10px}#og-sign i{display:inline-block;margin-top:14px;
  font:700 22px "Baloo 2",system-ui,sans-serif;font-style:normal;background:#2fd18b;color:#1a1240;padding:4px 14px;border-radius:999px;text-shadow:none}
  #prog,#hud-tl,#hud-tr,#jeb,#toast,#touch,#pause,#tut{display:none!important}</style>
<div id="og-sign">DalalRider<small>Chart pe ride karo 🛺</small><i>dalalrider.in · free browser game</i></div>
<script>
window.__OG_LIVE=${JSON.stringify(liveSeries)};
addEventListener("load",()=>setTimeout(()=>{
  for(const x of SYMBOLS)if(!DATA[x.y])DATA[x.y]=simSeries(x);
  if(window.__OG_LIVE)DATA[${JSON.stringify(SYM)}]=window.__OG_LIVE;
  lsSet("dr_tut","1");lsSet("dr_rot","1");setRideMode("aaram");setVehicle("auto");
  quickPlay(SYMBOLS.find(s=>s.y===${JSON.stringify(SYM)}),"1Y","free");countT=0;clearToast();
  const F=terrain.feats||[],f=F.filter(f=>f.type==="up").sort((a,b)=>b.amp-a.amp)[0]||{x0:terrain.length*0.4};
  resetBike(Math.max(3.5*terrain.seg,f.x0-terrain.seg*1.6));keys.ArrowUp=true;keys.ShiftLeft=true;
  let t=performance.now(),n=0;const raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;
  const step=()=>{t+=1000/60;loop(t);};   // drive the sim synchronously (rAF stubbed so loops don't pile up)
  while(n<600&&(bike.onGround||bike.airT<0.22)){step();n++;}
  keys.ArrowUp=keys.ShiftLeft=false;for(let i=0;i<40;i++)step();   // let the camera settle on the jump
  // safe margins: keep only hoardings fully inside the frame (≥32px from the edges) and clear of the sign on the left
  const hw=220,ref=camX+W*0.36;terrain.ins=(terrain.ins||[]).filter(b=>{const x=W*0.36+((LEAD+b.i)*terrain.seg-ref)*0.6;return x-hw/2>=560&&x+hw/2<=W-32;});
  window.requestAnimationFrame=raf;paused=true;clearToast();window.__OG_READY=1;
},300));
</script>`;
fs.writeFileSync(path.join(tmp, "og.html"), fs.readFileSync(path.join(root, "index.html"), "utf8").replace("</body>", scene + "</body>"));

// minimal CDP: one headless Chrome, screenshot pages after they say they're ready
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, ["--headless=new", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--mute-audio", "--no-first-run",
  `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(tmp, "prof")}`, "about:blank"], { stdio: "ignore" });
let ver; for (let i = 0; i < 100 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(100); } }
const ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || {}); pend.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
async function shot(file, url, w, h, ready) {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send("Page.navigate", { url }, sessionId);
  for (let i = 0; i < 150; i++) {
    const r = await send("Runtime.evaluate", { expression: ready, returnByValue: true }, sessionId);
    if (r.result && r.result.value) break; await sleep(100);
  }
  await sleep(600);
  const r = await send("Page.captureScreenshot", { format: "png" }, sessionId);
  fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  await send("Target.closeTarget", { targetId });
}
try {
  await shot(path.join(root, "og.png"), "file://" + path.join(tmp, "og.html"), 1200, 630, "window.__OG_READY===1&&document.fonts.status==='loaded'");
  const svg = fs.readFileSync(path.join(root, "favicon.svg"), "utf8");
  for (const [name, px] of [["apple-touch-icon.png", 180], ["icon-512.png", 512]]) {
    fs.writeFileSync(path.join(tmp, "i.html"), `<body style="margin:0;background:#1a1240">${svg.replace("<svg ", `<svg width="${px}" height="${px}" `).replace('rx="14"', 'rx="0"')}</body>`);
    await shot(path.join(root, name), "file://" + path.join(tmp, "i.html"), px, px, "document.readyState==='complete'");
  }
  console.log(`wrote og.png (${liveSeries ? "live" : "demo"} ${SYM}), apple-touch-icon.png, icon-512.png`);
} finally { ws.close(); chrome.kill(); }
