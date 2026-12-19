/**
 * A build-beside-mockup sheet (a tool, not a check): lays images side by side with a caption each and writes one PNG.
 *
 *   bun scripts/shots/beside-sheet.ts --out=<file.png> --title="…" <caption>=<image> [<caption>=<image> …]
 *
 * Each image is drawn 390 px wide (its own aspect kept), so a 390 × 844 phone shot and a mockup sheet's phone line up.
 */
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = arg("out");
if (!out) throw new Error("--out=<file.png> is needed");
const title = arg("title") ?? "";
const width = Number(arg("width") ?? 390);
const items = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((a) => {
  const at = a.indexOf("=");
  return { caption: a.slice(0, at), file: resolve(a.slice(at + 1)) };
});
const mime = (f: string) => ({ ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg" })[extname(f)] ?? "image/png";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = `<!doctype html><html><body style="margin:0;background:#04060C;color:#EEF2FF;font:600 15px system-ui,sans-serif">
<div style="padding:18px 22px 6px;font-size:20px;font-weight:800">${esc(title)}</div>
<div id="row" style="display:inline-flex;gap:22px;padding:10px 22px 22px;align-items:flex-start">
${items.map((it) => `<figure style="margin:0;width:${width}px"><figcaption style="margin-bottom:8px;color:#E2C07A">${esc(it.caption)}</figcaption>
<img style="width:${width}px;display:block;border:1px solid #223058" src="data:${mime(it.file)};base64,${readFileSync(it.file).toString("base64")}"></figure>`).join("\n")}
</div></body></html>`;
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await browser.newPage({ viewport: { width: items.length * (width + 22) + 44, height: 900 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log(`wrote ${out}`);
