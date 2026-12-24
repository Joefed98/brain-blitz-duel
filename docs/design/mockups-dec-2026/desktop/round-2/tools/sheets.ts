/**
 * Round 2's sheets, laid out from the finished pictures (a mockup tool).
 *   MIX=<dir> ROUND1=<dir of A and C> SCREENS=<dir> KIT=<dir> bun docs/design/mockups-dec-2026/desktop/round-2/tools/sheets.ts <out dir> [sheet,…]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../../scripts/theme-screens";
import { gameDisplayName } from "../../../../../../src/lib/duel/gameNames";

const ROOT = resolve(import.meta.dir, "../../../../../..");
const [out, only] = process.argv.slice(2) as [string, string?];
const [M, R1, S, K] = [
  process.env.MIX!,
  process.env.ROUND1!,
  process.env.SCREENS!,
  process.env.KIT!,
].map((p) => resolve(p)) as [string, string, string, string];
mkdirSync(out, { recursive: true });
const u = (p: string) => `file://${p}`;
const nm = (t: string) => gameDisplayName(t as never);
const CSS = `@font-face{font-family:Archivo;src:url(${u(`${ROOT}/public/fonts/archivo-var-latin.woff2`)}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Archivo;color:#EEF2FF;background:linear-gradient(180deg,#171D2B,#121825);padding:64px 60px 60px}
h1{font-size:64px;font-weight:900;font-stretch:122%;line-height:1.05}h1+p{font-size:27px;line-height:1.45;color:#B5C6DD;max-width:1800px;margin:16px 0 44px;font-weight:500}
h2{font-size:32px;font-weight:900;font-stretch:115%}h2 small{font-size:21px;font-weight:600;font-stretch:100%;color:#B0BCDA;margin-left:12px}
img{display:block;width:100%;border-radius:10px;box-shadow:0 0 0 1px rgb(214 226 255/.18)}
.g{display:grid}.sz{font-size:19px;color:#B0BCDA;font-weight:600;margin:9px 0 0}.n{font-size:22px;line-height:1.42;color:#C9D6EA;font-weight:500}.n b{color:#fff}
.kit{box-shadow:none;border-radius:0}.p{background:rgb(9 12 24/.55);border-radius:14px;padding:26px;box-shadow:inset 0 0 0 1px rgb(214 226 255/.12)}
td{font-size:22px;padding:13px 26px 13px 0;border-top:1px solid rgb(214 226 255/.15);color:#C9D6EA;font-weight:500;vertical-align:top}td:first-child{color:#fff;font-weight:800;white-space:nowrap}table{border-collapse:collapse;width:100%}`;
const OWN: Record<string, string> = {
  wordsmith: "Study family frame",
  tubes: "Study family frame, the same model as Nucleus",
  snake: "Cabinet family frame",
  pool: "Club family frame",
  ricochet: "Hero, its own model",
  minigolf: "Hero, its own model",
};
const both = (a: string, b: string) =>
  `<div class="g" style="grid-template-columns:1200px 1080px;gap:24px"><div><img src="${u(a)}"><p class="sz">1920 × 1080</p></div><div><img src="${u(b)}"><p class="sz">1440 × 900</p></div></div>`;
const three = (t: string) =>
  `<h2 style="margin:0 0 14px">${nm(t)}<small>${OWN[t]}</small></h2>${["1920x1080", "1440x900"]
    .map(
      (s) =>
        `<div class="g" style="grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:${s === "1920x1080" ? 8 : 54}px">${(
          [
            ["A", R1],
            ["C", R1],
            ["M", M],
          ] as const
        )
          .map(
            ([d, p]) =>
              `<div><img src="${u(`${p}/${d}-${t}-${s}.png`)}"><p class="sz">${s.replace("x", " × ")}</p></div>`,
          )
          .join("")}</div>`,
    )
    .join("")}`;
const SHEETS: Record<string, [number, () => string]> = {
  "1-the-mix": [
    2424,
    () =>
      `<h1>Round 2: the mix of A and C</h1><p>The game’s world fills the window, sharp. A frame made for that world holds the board at 96% of the window’s height, and two framed boards carry your figures and the standings. The timer and the race run in grooves cut into the frame. No top bar during a round.</p>${["wordsmith", "tubes", "snake", "ricochet", "minigolf", "pool"].map((t) => `<section style="margin-bottom:46px"><h2 style="margin-bottom:14px">${nm(t)}<small>${OWN[t]}</small></h2>${both(`${M}/M-${t}-1920x1080.png`, `${M}/M-${t}-1440x900.png`)}</section>`).join("")}`,
  ],
  "2-three-way": [
    2900,
    () => `<h1>A, C and the mix</h1><p>One game on a shared family frame and one with its own. The same moment of play in all three.</p>
<div class="g" style="grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:40px"><div><h2>A. Open world</h2><p class="n" style="margin-top:8px">Board 100%. World sharp, dimmed beside the board so loose text can be read.</p></div><div><h2>C. The set piece</h2><p class="n" style="margin-top:8px">Board 86%. World blurred. Framed boards, smaller text.</p></div><div><h2 style="color:#E2C07A">The mix</h2><p class="n" style="margin-top:8px">Board 96%. World sharp. Framed boards, with text the size of A’s or larger.</p></div></div>${three("wordsmith")}${three("ricochet")}`,
  ],
  "3-one-frame-two-games": [
    2424,
    () => {
      const piece = (n: string, t: string, d: string) =>
        `<div class="p"><div style="position:relative;height:1000px;overflow:hidden">${`<img class="kit" style="position:absolute;height:1000px;width:auto;left:0" src="${u(`${K}/${n}-side.png`)}"><img class="kit" style="position:absolute;height:1000px;width:auto;left:478px" src="${u(`${K}/${n}-jamb.png`)}"><img class="kit" style="position:absolute;height:20px;width:auto;left:589px;top:0" src="${u(`${K}/${n}-rail-t.png`)}"><img class="kit" style="position:absolute;height:20px;width:auto;left:589px;bottom:0" src="${u(`${K}/${n}-rail-b.png`)}">`}</div><h2 style="margin-top:20px">${t}</h2><p class="n" style="margin-top:6px">${d}</p></div>`;
      return `<h1>One frame, two games</h1><p>Nucleus and Polypotions wear the same model. Each game supplies three materials, a backing colour and one small ornament from a shared box. Judge here whether that is enough to make them feel like two places.</p>
<div class="g" style="grid-template-columns:repeat(3,1fr);gap:24px;margin-bottom:40px">${piece("bare", "The Study frame, undressed", "One model for Word, Number, Pattern and Logic.")}${piece("nucleus", "Dressed for Nucleus", "Violet enamel, brass, an instrument dial.")}${piece("tubes", "Dressed for Polypotions", "Steel-blue paint, copper, the shop’s crocks.")}</div>
<div class="g" style="grid-template-columns:1fr 1fr;gap:24px;margin-bottom:44px"><img src="${u(`${M}/M-wordsmith-1920x1080.png`)}"><img src="${u(`${M}/M-tubes-1920x1080.png`)}"></div>
<h2 style="margin-bottom:14px">The whole family</h2><table><tr><td>Study</td><td>Word, Number, Pattern, Logic</td><td>45 games</td><td>Shown on Nucleus and Polypotions</td></tr><tr><td>Cabinet</td><td>Retro, Action, Speed, Attention</td><td>40 games</td><td>Shown on Meteor</td></tr><tr><td>Club</td><td>Sports, Cards &amp; Board, Strategy</td><td>23 games</td><td>Shown on Cue Ball</td></tr><tr><td>Heroes</td><td>Any game that earns its own model</td><td>From the counts above</td><td>Shown on Moon Climb and Crazy Golf</td></tr></table>`;
    },
  ],
  "4-standings": [
    2424,
    () =>
      `<h1>Standings, between rounds</h1><p>The only app screen the mix changes. With no top bar in a round, one that came back after every round would make the page jump. The room code and buttons now stay at the bottom right from the first round to the last, and the text is as large as on the side boards.</p>${both(`${S}/standingsMix-1920x1080.png`, `${S}/standingsMix-1440x900.png`)}`,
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
