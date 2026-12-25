/**
 * The mockup sheets, laid out from the finished pictures (a mockup tool).
 *   FRAMES=<dir> SCREENS=<dir> TODAY=<dir> bun docs/design/mockups-dec-2026/desktop/tools/sheets.ts <out dir> [sheet,…]
 */
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../scripts/theme-screens";
import { gameDisplayName } from "../../../../../src/lib/duel/gameNames";

const ROOT = resolve(import.meta.dir, "../../../../..");
const [out, only] = process.argv.slice(2) as [string, string?];
const [F, S, T] = [process.env.FRAMES!, process.env.SCREENS!, process.env.TODAY!].map((p) =>
  resolve(p),
);
mkdirSync(out, { recursive: true });
const u = (p: string) => `file://${p}`;
const GAMES = ["wordsmith", "tubes", "snake", "ricochet", "minigolf", "pool"];
const nm = (t: string) => gameDisplayName(t as never);
const CSS = `@font-face{font-family:Archivo;src:url(${u(`${ROOT}/public/fonts/archivo-var-latin.woff2`)}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Archivo;color:#EEF2FF;background:linear-gradient(180deg,#171D2B,#121825);padding:64px 60px 60px}
h1{font-size:64px;font-weight:900;font-stretch:122%;line-height:1.05}h1+p{font-size:27px;line-height:1.45;color:#B5C6DD;max-width:1720px;margin:16px 0 44px;font-weight:500}
h2{font-size:32px;font-weight:900;font-stretch:115%}h3{font-size:24px;font-weight:800}
img{display:block;width:100%;border-radius:10px;box-shadow:0 0 0 1px rgb(214 226 255/.18)}
.g{display:grid}.sz{font-size:19px;color:#B0BCDA;font-weight:600;margin:9px 0 0}
.n{font-size:22px;line-height:1.42;color:#C9D6EA;font-weight:500}.n b{color:#fff}`;
const row = (a: string, b: string, t: string) =>
  `<section style="margin-bottom:46px"><h2 style="margin-bottom:14px">${t}</h2><div class="g" style="grid-template-columns:1200px 1080px;gap:24px"><div><img src="${u(a)}"><p class="sz">1920 × 1080</p></div><div><img src="${u(b)}"><p class="sz">1440 × 900</p></div></div></section>`;

const D = {
  A: [
    "A. Open world",
    "The game’s own world fills the window, sharp and still, and the board stands in it at the full height of the screen. The timer runs down the board’s left edge and the race climbs its right edge, so both are read without looking away. Everything else sits in two quiet columns next to the board.",
  ],
  B: [
    "B. Broadcast",
    "The same bones for every game, like a sports broadcast: a score bar over the top with you and your rival either side of the clock, solid slate cards beside the board, and the game’s world as soft blurred light behind. The board is 88% of the window’s height.",
  ],
  C: [
    "C. The set piece",
    "The board is built into a real object from the game’s world: a brass instrument, an apothecary’s dresser, an arcade cabinet, a temple gate, a fairground booth, a mahogany frame. The room and the keys sit on its plaques. The board is 86% of the window’s height, because the object needs room.",
  ],
} as const;
const TODAY: [string, string, string][] = [
  [
    "home",
    "Home",
    "Two gold buttons and a third in the pop-up. At 1920 everything sits in the middle 60% of the window and the text stays phone size.",
  ],
  [
    "games",
    "Games",
    "Four tiles across on a 1920 screen. The game of the week is a small tile in an empty blue strip.",
  ],
  [
    "compete",
    "Compete",
    "The right third is empty. At 1280 the badge covers the rating and the arcade figure is cut off.",
  ],
  ["shop", "Shop", "Stops halfway across the window. The things for sale are thumbnails."],
  ["you", "You", "Your card is the smallest thing on your own page, with nothing under it."],
  [
    "lobby",
    "Room lobby",
    "The players are listed twice, side by side. The room code, the thing people need to read from across a room, is small.",
  ],
  [
    "intro",
    "Round intro",
    "The example is a phone picture in a wide black box, about a tenth of the window.",
  ],
  [
    "round-wordsmith",
    "Nucleus",
    "A fault: at 1920 the wheel is squashed and the letter tiles cover each other, so the T can’t be read. Flat navy all round.",
  ],
  ["round-tubes", "Polypotions", "Flat navy again. The right panel is ten rows of “playing 0”."],
  ["round-snake", "Meteor", "The nebula stops at two hard edges, with black boxes either side."],
  ["round-ricochet", "Moon Climb", "Repeated brick fills the sides. No valley, no moonlight."],
  [
    "round-minigolf",
    "Crazy Golf",
    "The best use of the window, but the course itself runs past the phone’s edges, so a desktop player sees more than a phone player.",
  ],
  [
    "round-pool",
    "Cue Ball",
    "How much of the table you see changes with the window: both side rails at 1280, less at 1920. Brown nothing either side.",
  ],
  [
    "answer-reveal-puzzle",
    "Answer reveal",
    "The board is pushed to the right, with empty green beside it.",
  ],
  [
    "results-standings",
    "Standings",
    "The new slate is good. The same six players are listed twice, and the side panel’s cards overlap.",
  ],
];
const todayPic = (k: string, size: string) => {
  for (const d of [T, `${T}/../t1`]) {
    const f =
      existsSync(d) && readdirSync(d).find((x) => x.startsWith(k) && x.endsWith(`${size}.png`));
    if (f) return `${d}/${f}`;
  }
  throw new Error(`${k} ${size}`);
};
const SHEETS: Record<string, [number, () => string]> = {
  "1-today": [
    3000,
    () => `<h1>Today on a computer</h1><p style="max-width:2500px">The app as it is, at three window sizes. A computer layout already exists, and it does hold together. What’s weak is that the window is filled by a side rail, a room panel and plain colour, not by the game. The type and tiles stay phone size however big the screen, and most screens repeat themselves in the side panel.</p>
<div class="g" style="grid-template-columns:repeat(5,1fr);gap:44px 30px">${TODAY.map(([k, t, n]) => `<div><h3 style="margin-bottom:10px">${t}</h3><img src="${u(todayPic(k, "1920x1080"))}"><div class="g" style="grid-template-columns:1fr 1.04fr;gap:10px;margin-top:10px;align-items:start"><img src="${u(todayPic(k, "1440x900"))}"><img src="${u(todayPic(k, "1280x720"))}"></div><p class="n" style="margin-top:12px">${n}</p></div>`).join("")}</div><p class="sz" style="margin-top:34px">In each group: 1920 × 1080 on top, 1440 × 900 bottom left, 1280 × 720 bottom right. Made-up players, network stubbed.</p>`,
  ],
  ...Object.fromEntries(
    (["A", "B", "C"] as const).map(
      (d, i) =>
        [
          `${i + 2}-direction-${d.toLowerCase()}`,
          [
            2424,
            () =>
              `<h1>${D[d][0]}</h1><p>${D[d][1]}</p>${GAMES.map((t) => row(`${F}/${d}-${t}-1920x1080.png`, `${F}/${d}-${t}-1440x900.png`, nm(t))).join("")}`,
          ],
        ] as [string, [number, () => string]],
    ),
  ),
  "5-side-by-side": [
    2900,
    () => `<h1>Pick one</h1><p>The same six games at the same moment, at 1920 × 1080. The sim, the board’s shape and what a player can see are the same in all three.</p>
<div class="g" style="grid-template-columns:repeat(3,1fr);gap:26px 26px">${(["A", "B", "C"] as const).map((d) => `<div><h2>${D[d][0]}${d === "A" ? ` <span style="font-size:22px;color:#E2C07A;font-stretch:100%">Recommended</span>` : ""}</h2><p class="n" style="margin-top:10px">${{ A: "<b>Board:</b> full height, the biggest of the three. <b>Around it:</b> the world, sharp. <b>To build:</b> one layout and one wide picture per game. <b>Slow laptop:</b> one still picture, nothing blurred live.", B: "<b>Board:</b> 88% of the height. <b>Around it:</b> soft light. <b>To build:</b> the cheapest, one layout and a tiny blurred picture per game. <b>Slow laptop:</b> the lightest of the three.", C: "<b>Board:</b> 86% of the height, the smallest. <b>Around it:</b> a built object. <b>To build:</b> the dearest, an object modelled for every game at several window shapes. <b>Slow laptop:</b> two large pictures to load and hold." }[d]}</p></div>`).join("")}${GAMES.map((t) => (["A", "B", "C"] as const).map((d, i) => `<div><img src="${u(`${F}/${d}-${t}-1920x1080.png`)}">${i ? "" : `<p class="sz">${nm(t)}</p>`}</div>`).join("")).join("")}</div>`,
  ],
  "6-app-screens": [
    2424,
    () =>
      `<h1>The app screens, in direction A</h1><p>Laid out for a wide window. The side rail becomes one bar across the top, so every page gets the full width. Pages sit on the slate you chose, and the games’ worlds appear only where a game is being offered. One gold button a screen.</p>${(
        [
          ["home", "Home"],
          ["games", "Games"],
          ["compete", "Compete"],
          ["shop", "Shop"],
          ["you", "You"],
          ["lobby", "Room lobby"],
          ["standings", "Standings"],
          ["winner", "The winner"],
        ] as const
      )
        .map(([k, t]) => row(`${S}/${k}-1920x1080.png`, `${S}/${k}-1440x900.png`, t))
        .join("")}`,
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
