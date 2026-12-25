/**
 * Round 3's sheets, laid out from the finished pictures (a mockup tool).
 *   ASSETS=<dir> MIX=<screens dir> bun docs/design/mockups-dec-2026/desktop/round-3/tools/sheets.ts <out dir> [sheet,…]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../../scripts/theme-screens";
import { gameDisplayName } from "../../../../../../src/lib/duel/gameNames";
import { PAIRS } from "./games";

const ROOT = resolve(import.meta.dir, "../../../../../..");
const [out, only] = process.argv.slice(2) as [string, string?];
const A = resolve(process.env.ASSETS!);
const M = resolve(process.env.MIX!);
mkdirSync(out, { recursive: true });
const u = (p: string) => `file://${p}`;
const nm = (t: string) => gameDisplayName(t as never);
/** Each family: its place, and what marks its frame. */
const FAMILY: Record<string, [string, string, string]> = {
  Word: ["word", "Library", "Reeded pilasters, collars and corner roundels"],
  Number: ["number", "Counting hall", "Abacus beads on rods"],
  Logic: ["logic", "Cloister", "Coffered panels with studs"],
  Pattern: ["pattern", "Tiled court", "Lozenge inlay and a stepped head"],
  Speed: ["speed", "Tunnel", "Swept fins and cut corners"],
  Attention: ["attention", "Harbour lookout", "Portholes, rivets and a ship’s lantern"],
  Retro: ["retro", "Arcade hall", "A cabinet’s cheeks and a lit edge"],
  Action: ["action", "Engine shed", "Lattice girders, hung from a beam"],
  Sports: ["sports", "Stadium", "Clubhouse timber and brass"],
  "Cards & Board": ["cards", "Card salon", "Buttoned leather, nailheads and a gilt shell"],
  Strategy: ["strategy", "Campaign tent", "Brass-bound chest and a rolled map"],
};
const CSS = `@font-face{font-family:Archivo;src:url(${u(`${ROOT}/public/fonts/archivo-var-latin.woff2`)}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Archivo;color:#EEF2FF;background:linear-gradient(180deg,#171D2B,#121825);padding:64px 60px 60px}
h1{font-size:64px;font-weight:900;font-stretch:122%;line-height:1.05}h1+p{font-size:27px;line-height:1.45;color:#B5C6DD;max-width:1800px;margin:16px 0 44px;font-weight:500}
h2{font-size:32px;font-weight:900;font-stretch:115%;margin-bottom:14px}h2 small{font-size:21px;font-weight:600;font-stretch:100%;color:#B0BCDA;margin-left:12px}
img{display:block;width:100%;border-radius:10px;box-shadow:0 0 0 1px rgb(214 226 255/.18)}
.g{display:grid;gap:24px}.s{margin-bottom:46px}.sz{font-size:21px;color:#B0BCDA;font-weight:600;margin:9px 0 0}
.kit{position:absolute;box-shadow:none;border-radius:0;width:auto}.p{background:rgb(9 12 24/.55);border-radius:14px;padding:22px;box-shadow:inset 0 0 0 1px rgb(214 226 255/.12)}.p h2{margin:16px 0 4px}.p p{font-size:21px;line-height:1.35;color:#C9D6EA;font-weight:500}`;
const shot = (t: string, size: string, words = "") =>
  `<div><img src="${u(`${M}/M-${t}-${size}.png`)}"><p class="sz">${words || nm(t)}</p></div>`;
const pairs = (size: string) =>
  PAIRS.map(
    ([c, a, b]) =>
      `<section class="s"><h2>${c}<small>${FAMILY[c]![2]}</small></h2><div class="g" style="grid-template-columns:1fr 1fr">${shot(a, size)}${shot(b, size)}</div></section>`,
  ).join("");
const SHEETS: Record<string, [number, () => string]> = {
  "1-every-family": [
    2424,
    () =>
      `<h1>A frame for every category, on two games each</h1><p>1920 × 1080. The model belongs to the category; the materials, colours and ornament belong to the game. Every frame has the same measurements, so one layout serves all of them.</p>${pairs("1920x1080")}`,
  ],
  "2-every-family-1440": [
    2424,
    () => `<h1>The same 22 games on a laptop</h1><p>1440 × 900.</p>${pairs("1440x900")}`,
  ],
  "3-the-frames": [
    2424,
    () =>
      `<h1>The eleven frames, undressed</h1><p>What a game wears before it has art of its own: the app’s slate, with the category’s colour in the metal. Each is four pieces: a side board, an upright, a top rail and a bottom rail.</p><div class="g" style="grid-template-columns:repeat(4,1fr)">${PAIRS.map(
        ([c]) => {
          const k = (p: string) => u(`${A}/kit/family-${FAMILY[c]![0]}-${p}.png`);
          return `<div class="p"><div style="position:relative;height:780px;overflow:hidden"><img class="kit" style="height:780px;left:0" src="${k("side")}"><img class="kit" style="height:780px;left:373px" src="${k("jamb")}"><img class="kit" style="height:16px;left:460px;top:0" src="${k("rail-t")}"><img class="kit" style="height:16px;left:460px;bottom:0" src="${k("rail-b")}"></div><h2>${c}</h2><p>${FAMILY[c]![2]}</p></div>`;
        },
      ).join("")}</div>`,
  ],
  "4-family-worlds": [
    2424,
    () =>
      `<h1>A family world for every category</h1><p>For games with no wide picture of their own. Left: in the app’s slate. Right: the same picture in one game’s colours. Recolouring takes seconds, so every game gets its own from day one.</p><div class="g" style="grid-template-columns:1fr 1fr;gap:36px 40px">${(
        [
          ["Word", "tilegrid"],
          ["Number", "kakuro"],
          ["Logic", "bridges"],
          ["Pattern", "iceslide"],
          ["Speed", "sprint"],
          ["Attention", "spotdiff"],
          ["Retro", "breaker"],
          ["Action", "reactor"],
          ["Sports", ""],
          ["Cards & Board", "mahjong"],
          ["Strategy", "outpost"],
        ] as const
      )
        .map(
          ([c, t]) =>
            `<section><h2>${c}<small>${FAMILY[c]![1]}${t ? `, then ${nm(t)}` : ". Both Sports games shown have their own"}</small></h2><div class="g" style="grid-template-columns:1fr 1fr;gap:12px"><img src="${u(`${A}/worlds/plain-${FAMILY[c]![0]}.png`)}">${t ? `<img src="${u(`${A}/worlds/${t}.png`)}">` : ""}</div></section>`,
        )
        .join("")}</div>`,
  ],
  "5-other-cases": [
    2424,
    () =>
      `<h1>The other cases</h1><p>What the layout does when something is missing, small or full.</p>
<section class="s"><h2>No art yet<small>The undressed frame, the family world in slate, the board on slate</small></h2><div class="g" style="grid-template-columns:1fr 1fr">${shot("fillomino", "1920x1080")}${shot("divide", "1920x1080")}</div></section>
<section class="s"><h2>1280 × 720<small>The board keeps 96%; the side boards grow 1.2 times against it so the text holds its size</small></h2><div class="g" style="grid-template-columns:1fr 1fr">${shot("kakuro", "1280x720")}${shot("swing", "1280x720")}</div></section>
<section class="s"><h2>Too narrow for two side boards<small>One side board: figures above, standings below. The keys move to the game menu</small></h2><div class="g" style="grid-template-columns:1fr 1fr 1fr">${shot("tubes", "1024x768", "1024 × 768, Polypotions")}${shot("bubble", "1024x768", "1024 × 768, Coral Pop")}${shot("swing", "1024x600", "1024 × 600, Grappler")}</div></section>
<section><h2>A full room of 16<small>The first three, then you with the player each side of you</small></h2><div class="g" style="grid-template-columns:1fr 1fr">${shot("reactor", "1920x1080-crowd", "1920 × 1080, The Reactor")}${shot("reactor", "1440x900-crowd", "1440 × 900")}</div></section>`,
  ],
};
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
});
await Promise.all(
  (only ? only.split(",") : Object.keys(SHEETS)).map(async (k) => {
    const [w, body] = SHEETS[k]!;
    const html = `${out}/${k}.html`;
    writeFileSync(
      html,
      `<!doctype html><meta charset="utf-8"><style>${CSS}</style><body style="width:${w}px">${body()}`,
    );
    const page = await (
      await browser.newContext({ viewport: { width: w, height: 1200 } })
    ).newPage();
    await page.goto(u(resolve(html)), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}/${k}.png`, fullPage: true });
    console.log(k);
  }),
);
await browser.close();
