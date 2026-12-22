// node render.mjs <id> [state,state] : draws a game's pictures at 390x844 and 375x667 (2x) into ../<id>/.
import { createRequire } from "node:module"; import { readFileSync, mkdirSync, existsSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
import { screen } from "./kit.mjs";
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW ?? "playwright");
const here = dirname(fileURLToPath(import.meta.url)); const id = process.argv[2]; const only = process.argv[3]?.split(",");
const game = await import(`./games/${id}.mjs`); const deals = JSON.parse(readFileSync(join(here, "deals.json"), "utf8"))[id];
const uri = (p) => "data:image/png;base64," + readFileSync(p).toString("base64");
const heads = { left: uri(join(here, "headers", id + "-l.png")), right: uri(join(here, "headers", id + "-r.png")) };
const font = readFileSync(join(here, "../../../../../../public/fonts/archivo-var-latin.woff2")).toString("base64");
const out = process.env.OUT ?? join(here, "..", id); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" }); const states = ["start", "mid", "win-1", "win-2", "win-3", "loss-1", "loss-2", "loss-3", "easy", "expert"];
for (const [W, H] of [[390, 844], [375, 667]]) {
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  for (const st of states) {
    if (only && !only.includes(st)) continue; if (process.env.SIZE && process.env.SIZE !== String(W)) continue;
    const lv = st === "easy" || st === "expert" ? st : "normal"; const a = game.draw({ st, lv, W, H, d: deals[lv] });
    await p.setContent(`<style>@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}body{margin:0;background:#000}svg{display:block}</style>${screen({ id, W, H, heads, ...a })}`);
    await p.evaluate(async () => { await document.fonts.load("800 20px Archivo"); await document.fonts.ready; });
    await p.screenshot({ path: join(out, `${st}-${W}.png`) });
  }
  await p.close();
}
await b.close();
