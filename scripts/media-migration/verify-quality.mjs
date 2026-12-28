#!/usr/bin/env node
/**
 * Step 2b: does the CDN copy look the same as the public/ original?
 * See docs/reference/public-images-migration.md §2 (re-encoding).
 *
 *   node scripts/media-migration/verify-quality.mjs                    # every "ok" entry in mapping.json
 *   node scripts/media-migration/verify-quality.mjs --pair /logo/oko-logo.webp https://…/oko-logo-….webp
 *   node scripts/media-migration/verify-quality.mjs --apply            # also mark failures "hold" in mapping.json
 *
 * Both images are decoded by headless Chrome (passed as data: URLs, so no
 * CORS) and compared pixel by pixel at the original's size:
 *   PSNR      ≥ 38 dB passes (visually indistinguishable for photos and logos)
 *   alpha     transparency must survive (no alpha → alpha, or vice versa, fails)
 *   size      width/height must match
 * SVGs are compared rasterised at their natural size.
 *
 * Read-only unless --apply. Writes scripts/media-migration/quality.json.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "../..");
const MAPPING = path.join(ROOT, "scripts/media-migration/mapping.json");
const OUT = path.join(ROOT, "scripts/media-migration/quality.json");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PSNR_MIN = Number(process.env.PSNR_MIN || 38);
const APPLY = process.argv.includes("--apply");

const MIME = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml" };
const dataUrl = (buf, type) => `data:${type};base64,${buf.toString("base64")}`;

let pairs;
if (process.argv.includes("--pair")) {
  const i = process.argv.indexOf("--pair");
  pairs = [[process.argv[i + 1], process.argv[i + 2]]];
} else {
  const mapping = JSON.parse(fs.readFileSync(MAPPING, "utf8"));
  pairs = Object.entries(mapping).filter(([, m]) => m.status === "ok").map(([p, m]) => [p, m.url]);
}
if (!pairs.length) {
  console.log("Nothing to compare (mapping.json is empty — run upload.mjs --apply first, or use --pair).");
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9400 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "mq-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
let ws, id = 1;
const pending = new Map();
const send = (method, params = {}) => new Promise((res) => { const i = id++; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

const COMPARE = `async (a, b) => {
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("decode failed")); i.src = src; });
  const [A, B] = await Promise.all([load(a), load(b)]);
  const w = A.naturalWidth, h = A.naturalHeight;
  const px = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
  const pa = px(A), pb = px(B);
  let se = 0, n = 0, alphaA = false, alphaB = false, maxd = 0;
  for (let i = 0; i < pa.length; i += 4) {
    if (pa[i + 3] < 255) alphaA = true;
    if (pb[i + 3] < 255) alphaB = true;
    for (let k = 0; k < 4; k++) { const d = pa[i + k] - pb[i + k]; se += d * d; n++; if (Math.abs(d) > maxd) maxd = Math.abs(d); }
  }
  const mse = se / n;
  return { w, h, bw: B.naturalWidth, bh: B.naturalHeight, psnr: mse === 0 ? 99 : +(10 * Math.log10(255 * 255 / mse)).toFixed(2), maxd, alphaA, alphaB };
}`;

const results = {};
try {
  let target;
  for (let i = 0; i < 30 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
    if (!target) await sleep(500);
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); } });

  for (const [pub, url] of pairs) {
    const ext = pub.split(".").pop().toLowerCase();
    try {
      const orig = dataUrl(fs.readFileSync(path.join(ROOT, "public", pub)), MIME[ext] || "image/webp");
      const res = await fetch(url);
      const copy = dataUrl(Buffer.from(await res.arrayBuffer()), res.headers.get("content-type") || "image/webp");
      const out = await send("Runtime.evaluate", { expression: `(${COMPARE})(${JSON.stringify(orig)}, ${JSON.stringify(copy)})`, awaitPromise: true, returnByValue: true });
      const r = out?.result?.value;
      if (!r) throw new Error(out?.exceptionDetails?.exception?.description || "compare failed");
      const problems = [];
      if (r.w !== r.bw || r.h !== r.bh) problems.push(`size ${r.w}×${r.h} → ${r.bw}×${r.bh}`);
      if (r.alphaA !== r.alphaB) problems.push(r.alphaA ? "transparency lost" : "transparency added");
      if (r.psnr < PSNR_MIN) problems.push(`PSNR ${r.psnr} dB < ${PSNR_MIN}`);
      results[pub] = { url, ...r, pass: problems.length === 0, problems };
      console.log(`${problems.length ? "FAIL" : "pass"}  ${pub}  PSNR ${r.psnr} dB, max Δ ${r.maxd}${problems.length ? "  — " + problems.join("; ") : ""}`);
    } catch (e) {
      results[pub] = { url, pass: false, problems: [e.message] };
      console.log(`FAIL  ${pub}  ${e.message}`);
    }
  }
} finally {
  try { ws?.close(); } catch {}
  chrome.kill();
  try { execSync(`taskkill /pid ${chrome.pid} /T /F`, { stdio: "ignore" }); } catch {}
}

fs.writeFileSync(OUT, JSON.stringify(results, null, 1) + "\n");
const failed = Object.entries(results).filter(([, r]) => !r.pass);
console.log(`\n${pairs.length - failed.length} pass, ${failed.length} fail (PSNR threshold ${PSNR_MIN} dB). Wrote ${path.relative(ROOT, OUT)}`);
if (APPLY && failed.length && fs.existsSync(MAPPING)) {
  const mapping = JSON.parse(fs.readFileSync(MAPPING, "utf8"));
  for (const [pub, r] of failed) if (mapping[pub]) Object.assign(mapping[pub], { status: "hold", problem: r.problems.join("; ") });
  fs.writeFileSync(MAPPING, JSON.stringify(mapping, null, 1) + "\n");
  console.log(`Marked ${failed.length} as "hold" in mapping.json — re-run upload.mjs to refresh the runtime map.`);
}
