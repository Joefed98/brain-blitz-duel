// Lays photographed frames on one sheet. node sheet.mjs <game> <out.png> "<title>" "<file>|<caption>" …
import { chromium } from "playwright"; import { readFileSync } from "node:fs";
const [game, out, title, ...items] = process.argv.slice(2), dir = new URL(`../${game}/`, import.meta.url).pathname;
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), p = await b.newPage({ viewport: { width: items.length * 420 + 30, height: 990 }, deviceScaleFactor: 2 });
await p.goto("http://127.0.0.1:5300/docs/design/mockups-dec-2026/claude/action/source/sheet.html");
await p.evaluate(async ([title, it]) => { document.body.innerHTML = `<h1 style="max-width:${it.length * 420 - 30}px">${title}</h1><main>${it.map(([s, c]) => `<figure><img src="${s}"><figcaption>${c}</figcaption></figure>`).join("")}</main>`; await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, [title, items.map((i) => { const [f, c] = i.split("|"); return ["data:image/png;base64," + readFileSync(f.startsWith("/") ? f : dir + f).toString("base64"), c]; })]);
await p.screenshot({ path: dir + out, fullPage: true }); await b.close(); console.log("sheet", dir + out);
