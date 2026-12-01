/**
 * Board sizes today against the two header versions (stage 2a, 30 Nov 2026; stage 3's 72-screen method for the 36 arcade games, and the
 * puzzles too). Each game's board is measured on the live round at 375×667 and 390×844: an arcade world's box
 * (`[data-arena-slot] > [data-game-arena]`) and a puzzle's board (`boardBox` of `[data-game-arena]`, the function the frame's tray uses),
 *   today:   the header as it is (60 px);
 *   ownRow:  the race strip as its own 22 px row under the header (what #534 draws once a room feeds it; arcade only);
 *   A:       the mock-up header at 60 px;
 *   B:       the mock-up header at `--height` px (default 50).
 *   bun scripts/shots/header-board-sizes.ts --url=<origin> --out=<file.json> --games=a,b [--height=50]
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { chromium } from "playwright";

import { boardBox } from "../../src/lib/boardBox";
import { applyMock, openGame } from "./header-mock-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? "board-sizes.json";
const HEIGHT = Number(arg("height") ?? 50);
const ARCADE = "balltrack,bastion,beat,blockfall,breaker,bubble,burst,clayshoot,cross,curling,fivehands,flip,freecell,freekick,homerun,hover,inkbridge,mahjong,matchup,minesweeper,minigolf,orbit,pinball,pool,pyramid,racing,rally,ricochet,skyline,snake,swing,tendrop,tilt,tripeaks,wavefront,whack".split(",");
const GAMES = arg("games")?.split(",") ?? [];
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const BOARD_BOX = boardBox.toString();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const result: Record<string, unknown> = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : {};
for (const game of GAMES) {
  const arcade = ARCADE.includes(game);
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", "{}"); } catch { /* none */ } });
    const page = await ctx.newPage();
    const key = `${game}@${w}x${h}`;
    try {
      if (!(await openGame(page, origin, game))) { result[key] = { error: "could not open" }; await ctx.close(); continue; }
      const measure = () => page.evaluate(([isArcade, src]) => {
        const arena = (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) as HTMLElement | null;
        if (!arena) return null;
        if (isArcade) {
          const r = arena.getBoundingClientRect();
          return [Math.round(r.width), Math.round(r.height)];
        }
        const fn = new Function(`return ${src as string}`)() as (e: Element) => { left: number; top: number; right: number; bottom: number };
        const b = fn(arena);
        return [Math.round(b.right - b.left), Math.round(b.bottom - b.top)];
      }, [arcade, BOARD_BOX] as const);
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
        await page.waitForTimeout(500);
        ownRow = await measure();
        await page.evaluate(() => document.getElementById("mock-own-row")?.remove());
        await page.waitForTimeout(500);
      }
      const m = await applyMock(page, { game, kind: arcade ? "room-arcade" : "room-puzzle", layout: "A", players: 16, me: 9, overcharge: arcade, final: arcade, theme: "dark" });
      await page.waitForTimeout(500);
      const A = await measure();
      await page.evaluate((hh) => document.querySelector<HTMLElement>(".game-frame-header")!.style.setProperty("height", `${hh}px`, "important"), HEIGHT);
      await page.waitForTimeout(900);
      const B = await measure();
      result[key] = { today, ownRow, A, B, headerH: m.headerH };
    } catch (error) {
      result[key] = { error: String((error as Error).message).split("\n")[0] };
    }
    await ctx.close();
  }
  writeFileSync(out, JSON.stringify(result, null, 1));
  console.log(game, JSON.stringify(result[`${game}@375x667`]));
}
await browser.close();
console.log("done");
