/**
 * Review shots for the player card (stage 6, PR 1): every size for the five test players (a long name, a guest, a hidden
 * player, a new player, a fully decorated one) and Valkyrie and Nova; the blank state and its landing. At 375 × 667 and
 * 390 × 844, dark and light, with and without reduced motion. No dev server: the card is drawn by the harness
 * (scripts/player-card-lib.tsx) over public/.
 *
 *   bun scripts/shots/player-card-shots.tsx [--out=screenshots/player-card-dec-2026] [--png]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { FullCard, MiniPlayerCard, miniWidthFor, PlayerChip, PlayerDisc, MINI_HEIGHTS, type CardPlayer } from "../../src/design/identity/card";
import { CHROMIUM, harnessPage, startHarnessServer, TEST_PLAYERS } from "../player-card-lib";

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? "screenshots/player-card-dec-2026";
/** JPEG at quality 90 keeps the committed set small (about a quarter of the PNGs); --png for lossless frames. */
const png = process.argv.includes("--png");
const shot = (name: string) => ({ path: join(out, `${name}.${png ? "png" : "jpg"}`), fullPage: true, ...(png ? {} : { type: "jpeg" as const, quality: 90 }) });
mkdirSync(out, { recursive: true });

const SIZES = [
  { w: 375, h: 667 },
  { w: 390, h: 844 },
] as const;

const CSS = `body{padding:16px}h2{font:800 18px/1.3 var(--jz-font);margin:20px 0 10px}p{font:600 13px/1.4 var(--jz-font);color:var(--jz-text-3);margin:4px 0 8px}
.stack{display:flex;flex-direction:column;gap:10px;align-items:flex-start}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.chiprow{background:var(--jz-surface);border:1px solid var(--jz-line);border-radius:12px;padding:6px 12px;width:100%;box-sizing:border-box;min-height:56px;display:flex;align-items:center}`;

function playerSheet(p: CardPlayer, label: string, fullW: number, roomW: number): ReactElement {
  return (
    <section>
      <h2>{label}</h2>
      <div className="stack">
        <FullCard player={p} width={fullW} />
        {MINI_HEIGHTS.slice()
          .reverse()
          .filter((h) => miniWidthFor(h) <= roomW)
          .map((h) => (
            <div key={h}>
              <p>Mini card, {h} px</p>
              <MiniPlayerCard player={p} height={h} />
            </div>
          ))}
        <p>Taller mini cards are wider than this phone ({roomW} px of room): the 150 px card is for tablets and computers.</p>
        <p>Chip (56 px row) and discs (40, 28, 20 px)</p>
        <div className="chiprow">
          <PlayerChip player={p} signature />
        </div>
        <div className="row">
          <PlayerDisc player={p} size={40} />
          <PlayerDisc player={p} size={28} />
          <PlayerDisc player={p} size={20} />
        </div>
      </div>
    </section>
  );
}

const SHEETS: [string, CardPlayer, string][] = [
  ["long", TEST_PLAYERS.long, "A long name (16 characters)"],
  ["guest", TEST_PLAYERS.guest, "A guest"],
  ["hidden", TEST_PLAYERS.hidden, "An under-18 or hidden player"],
  ["new", TEST_PLAYERS.newPlayer, "A new player, nothing earned"],
  ["decorated", TEST_PLAYERS.decorated, "Fully decorated"],
  ["valkyrie", TEST_PLAYERS.valkyrie, "Valkyrie (Obsidian)"],
  ["nova", TEST_PLAYERS.nova, "Nova (Season 1 Lightning)"],
];

/**
 * --minis[=tag]: the mini card's before / after pairs (Joe's review of #550): Valkyrie, Nova and a light card art (Frost on
 * the Gold frame) at every mini height that fits a 390 phone, dark and light, 390 × 844 only. Written as
 * minis-<who>-390x844-<theme>-<tag>.jpg.
 */
const minisArg = process.argv.find((a) => a.startsWith("--minis"));
if (minisArg) {
  const tag = minisArg.includes("=") ? minisArg.split("=")[1] : "after";
  const light: CardPlayer = { ...TEST_PLAYERS.long, name: "Juniper", look: { ...TEST_PLAYERS.long.look!, cardArt: "card-art.frost" } };
  const who: [string, CardPlayer][] = [["valkyrie", TEST_PLAYERS.valkyrie], ["nova", TEST_PLAYERS.nova], ["light-art", light]];
  const { chromium } = await import("playwright");
  const server = startHarnessServer();
  const browser = await chromium.launch({ executablePath: CHROMIUM });
  try {
    for (const theme of ["dark", "light"] as const) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      for (const [id, p] of who) {
        const body = renderToStaticMarkup(
          <section>
            <h2>{p.name}: mini cards ({tag})</h2>
            <div className="stack">
              {MINI_HEIGHTS.filter((h) => miniWidthFor(h) <= 358)
                .slice()
                .reverse()
                .map((h) => (
                  <div key={h}>
                    <p>{h} px</p>
                    <MiniPlayerCard player={p} height={h} />
                  </div>
                ))}
            </div>
          </section>,
        );
        server.setPage(harnessPage(body, { theme, extraCss: CSS }));
        await page.goto(`${server.url}/`);
        await page.waitForLoadState("networkidle");
        await page.waitForTimeout(150);
        await page.screenshot(shot(`minis-${id}-390x844-${theme}-${tag}`));
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.stop();
  }
  console.log(`mini card pairs (${tag}) in ${out}`);
  process.exit(0);
}

const { chromium } = await import("playwright");
const server = startHarnessServer();
const browser = await chromium.launch({ executablePath: CHROMIUM });
let n = 0;
try {
  for (const size of SIZES) {
    for (const theme of ["dark", "light"] as const) {
      for (const reduced of [false, true]) {
        const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2, reducedMotion: reduced ? "reduce" : "no-preference" });
        const page = await ctx.newPage();
        const tag = `${size.w}x${size.h}-${theme}${reduced ? "-reduced" : ""}`;
        const fullW = Math.min(343, size.w - 32);
        for (const [id, p, label] of SHEETS) {
          if (reduced && id !== "decorated") continue; // the reduced-motion pass shows one sheet and the landing
          server.setPage(harnessPage(renderToStaticMarkup(playerSheet(p, label, fullW, size.w - 32)), { theme, extraCss: CSS }));
          await page.goto(`${server.url}/`);
          await page.waitForLoadState("networkidle");
          await page.waitForTimeout(150);
          await page.screenshot(shot(`${id}-${tag}`));
          n++;
        }
        // The blank state, then the winner's name landing on gold's card and 2nd's on silver.
        const blank = (both: boolean, land: number) =>
          renderToStaticMarkup(
            <section>
              <h2>Blank, then the landing</h2>
              <div className="stack">
                <p>Silver (2nd)</p>
                {land >= 2 ? <MiniPlayerCard player={TEST_PLAYERS.valkyrie} height={72} landing /> : <MiniPlayerCard player={TEST_PLAYERS.valkyrie} height={72} blank />}
                <p>Gold (the winner)</p>
                {both && land >= 1 ? <MiniPlayerCard player={TEST_PLAYERS.nova} height={72} landing /> : <MiniPlayerCard player={TEST_PLAYERS.nova} height={72} blank />}
              </div>
            </section>,
          );
        // Each frame is the landing paused at a moment (ms from its start): mid-landing, landed.
        for (const [step, land, at] of [
          ["0-blank", 0, 0],
          ["1-gold-landing", 1, reduced ? 60 : 200],
          ["2-gold-landed", 1, 2000],
          ["3-silver-landed", 2, 2000],
        ] as const) {
          server.setPage(harnessPage(blank(true, land), { theme, extraCss: CSS }));
          await page.goto(`${server.url}/`);
          await page.waitForLoadState("networkidle");
          await page.evaluate((t) => {
            for (const a of document.getAnimations()) {
              a.pause();
              a.currentTime = t;
            }
          }, at);
          await page.screenshot(shot(`blank-${step}-${tag}`));
          n++;
        }
        await ctx.close();
      }
    }
  }
} finally {
  await browser.close();
  server.stop();
}
console.log(`${n} shots in ${out}`);
