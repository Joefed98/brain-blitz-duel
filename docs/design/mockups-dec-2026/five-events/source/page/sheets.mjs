// node sheets.mjs: one picture per section of the gallery page, for reading on GitHub.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const { chromium } = createRequire("/opt/node22/lib/node_modules/")("playwright"), D = path.join(path.dirname(fileURLToPath(import.meta.url)), "../.."), NAMES = ["1-events", "2-design", "3-handover", "4-endings", "5-tv", "6-directions", "7-names", "8-worth-knowing"];
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5 }); await p.goto(pathToFileURL(path.join(D, "index.html")).href);
await p.evaluate(async () => { document.querySelectorAll("img").forEach((i) => (i.loading = "eager")); await document.fonts.ready; await Promise.all([...document.images].filter((i) => i.getAttribute("src")).map((i) => i.decode())); });
fs.mkdirSync(path.join(D, "sheets"), { recursive: true }); const s = p.locator("section"); if ((await s.count()) !== NAMES.length) throw new Error("sections and names differ");
for (const [i, n] of NAMES.entries()) await s.nth(i).screenshot({ path: path.join(D, "sheets", n + ".jpg"), type: "jpeg", quality: 84 });
await b.close(); console.log(NAMES.length, "sheets");
