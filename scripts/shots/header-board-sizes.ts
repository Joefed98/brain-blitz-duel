/**
 * Board sizes today against the header mock-up (stage 2a, 30 Nov 2026; stage 3's 72-screen method: 36 arcade games at 375×667 and 390×844).
 * For each game the world's box (`[data-arena-slot] > [data-game-arena]`) is measured three ways on the live round: today (the header as it
 * is), with the race strip as its own 22 px row under the header (what #534 draws once a room feeds it), and with the mock-up header (the
 * busiest one: 16 racers, Overcharge and the final round at once). Puzzles: the play region, today against the mock-up.
 *
 *   bun scripts/shots/header-board-sizes.ts --url=<origin> [--out=<file.json>] [--games=a,b]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { applyMock, openGame } from "./header-mock-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? "board-sizes.json";
const ARCADE = "balltrack,bastion,beat,blockfall,breaker,bubble,burst,clayshoot,cross,curling,fivehands,flip,freecell,freekick,homerun,hover,inkbridge,mahjong,matchup,minesweeper,minigolf,orbit,pinball,pool,pyramid,racing,rally,ricochet,skyline,snake,swing,tendrop,tilt,tripeaks,wavefront,whack".split(",");
const PUZZLES = "sudoku,chain,codeword,equation,gravity,spotdiff,tilegrid,flood".split(",");
const GAMES = (arg("games")?.split(",") ?? [...ARCADE, ...PUZZLES]);
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const result: Record<string, unknown> = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
for (const game of GAMES) {
  const arcade = ARCADE.includes(game);
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", "{}"); } catch { /* none */ } });
    const page = await ctx.newPage();
    try {
    if (!(await openGame(page, origin, game))) { result[`${game}@${w}x${h}`] = { error: "could not open" }; await ctx.close(); continue; }
    const measure = () => page.evaluate((isArcade) => {
      const el = (isArcade ? (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) : document.querySelector("[data-game-region]")) as HTMLElement | null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return [Math.round(r.width), Math.round(r.height)];
    }, arcade);
    const today = await measure();
    let ownRow: number[] | null = null;
    if (arcade) {
      await page.evaluate(() => {
        const header = document.querySelector(".game-frame-header")!;
        const spacer = document.createElement("div");
        spacer.id = "mock-own-row";
        spacer.setAttribute("style", "height:22px;flex:none");
        header.insertAdjacentElement("afterend", spacer);
      });
      await page.waitForTimeout(400);
      ownRow = await measure();
      await page.evaluate(() => document.getElementById("mock-own-row")?.remove());
      await page.waitForTimeout(400);
    }
    const m = await applyMock(page, { game, kind: arcade ? "room-arcade" : "room-puzzle", players: 16, me: 9, overcharge: arcade, final: arcade, theme: "dark" });
    await page.waitForTimeout(400);
    const mock = await measure();
    result[`${game}@${w}x${h}`] = { today, ownRow, mock, headerH: m.headerH };
    } catch (error) {
      result[`${game}@${w}x${h}`] = { error: String((error as Error).message).split("\n")[0] };
    }
    await ctx.close();
  }
  writeFileSync(out, JSON.stringify(result, null, 1));
  console.log(game, JSON.stringify(result[`${game}@375x667`]));
}
await browser.close();
console.log("done");
