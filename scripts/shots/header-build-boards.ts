/**
 * The header build's board table (30 Nov 2026): every board on the live round measured on THIS branch (the real 52 px header), at 375×667 and
 * 390×844, against today's (60 px, main) and the 52 px the design record predicted (docs/design/header-line-mockups/board-sizes.json).
 * Arcade: the world's box (`[data-arena-slot] > [data-game-arena]`); puzzles: the board box (`boardBox` of `[data-game-arena]`).
 *   bun scripts/shots/header-build-boards.ts --url=<origin> --record=<board-sizes.json of the design record> --out=<dir> [--games=a,b]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { boardBox } from "../../src/lib/boardBox";
import { openGame } from "./header-mock-lib";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split("=")[1];
const origin = (arg("url") ?? "").replace(/\/$/, "");
const out = arg("out") ?? ".";
const record = JSON.parse(readFileSync(arg("record") ?? "board-sizes.json", "utf8")) as Record<string, { today: number[] | null; ownRow: number[] | null; B: number[] | null }>;
const ARCADE = new Set("balltrack,bastion,beat,blockfall,breaker,bubble,burst,clayshoot,cross,curling,fivehands,flip,freecell,freekick,homerun,hover,inkbridge,mahjong,matchup,minesweeper,minigolf,orbit,pinball,pool,pyramid,racing,rally,ricochet,skyline,snake,swing,tendrop,tilt,tripeaks,wavefront,whack".split(","));
const games = arg("games")?.split(",") ?? [...new Set(Object.keys(record).map((k) => k.split("@")[0]!))];
const SIZES: [number, number][] = [[375, 667], [390, 844]];
const BOARD_BOX = boardBox.toString();
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const result: Record<string, { today: number[] | null; predicted: number[] | null; branch: number[] | null; headerH: number | null; error?: string }> = {};
for (const game of games) {
  for (const [w, h] of SIZES) {
    const key = `${game}@${w}x${h}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem("duelz-terms:v1", "{}"); } catch { /* none */ } });
    const page = await ctx.newPage();
    const base = { today: record[key]?.today ?? null, predicted: record[key]?.B ?? null };
    try {
      if (!(await openGame(page, origin, game))) { result[key] = { ...base, branch: null, headerH: null, error: "could not open" }; await ctx.close(); continue; }
      const m = await page.evaluate(([isArcade, src]) => {
        const arena = (document.querySelector("[data-arena-slot] > [data-game-arena]") ?? document.querySelector("[data-game-arena]")) as HTMLElement | null;
        const header = document.querySelector(".game-frame-header") as HTMLElement | null;
        if (!arena) return null;
        let box: number[];
        if (isArcade) {
          const r = arena.getBoundingClientRect();
          box = [Math.round(r.width), Math.round(r.height)];
        } else {
          const b = (new Function(`return ${src as string}`)() as (e: Element) => { left: number; top: number; right: number; bottom: number })(arena);
          box = [Math.round(b.right - b.left), Math.round(b.bottom - b.top)];
        }
        return { box, headerH: header ? Math.round(header.getBoundingClientRect().height) : null };
      }, [ARCADE.has(game), BOARD_BOX] as const);
      result[key] = { ...base, branch: m?.box ?? null, headerH: m?.headerH ?? null };
    } catch (error) {
      result[key] = { ...base, branch: null, headerH: null, error: String((error as Error).message).split("\n")[0]! };
    }
    await ctx.close();
  }
  console.log(game, JSON.stringify(result[`${game}@375x667`]));
}
await browser.close();
writeFileSync(join(out, "board-sizes.json"), JSON.stringify(result, null, 1));

// The table: today → branch, the gain, and whether it matches the design record's prediction.
const cell = (b: number[] | null) => (b ? `${b[0]}×${b[1]}` : "n/m");
const gain = (t: number[] | null, b: number[] | null) => (t && b ? (b[0]! === t[0]! && b[1]! === t[1]! ? "same" : `${b[0]! - t[0]! >= 0 ? "+" : ""}${b[0]! - t[0]!}×${b[1]! - t[1]! >= 0 ? "+" : ""}${b[1]! - t[1]!}`) : "n/m");
const smaller = (t: number[] | null, b: number[] | null) => Boolean(t && b && (b[0]! < t[0]! || b[1]! < t[1]!));
let shrunk = 0, gained = 0, same = 0, missing = 0, offRecord = 0;
const rows = (list: string[]) => list.map((g) => {
  const cols = SIZES.flatMap(([w, h]) => {
    const r = result[`${g}@${w}x${h}`];
    if (!r?.branch || !r.today) { missing++; return [cell(r?.today ?? null), cell(r?.branch ?? null), "n/m"]; }
    if (smaller(r.today, r.branch)) shrunk++;
    else if (gain(r.today, r.branch) === "same") same++;
    else gained++;
    if (r.predicted && (r.predicted[0] !== r.branch[0] || r.predicted[1] !== r.branch[1])) offRecord++;
    return [cell(r.today), cell(r.branch) + (smaller(r.today, r.branch) ? " ▼" : ""), gain(r.today, r.branch)];
  });
  return `| ${g} | ${cols.join(" | ")} |`;
}).join("\n");
const head = "| Game | 375 today | 52 px | gain | 390 today | 52 px | gain |\n|---|---|---|---|---|---|---|";
const arcade = games.filter((g) => ARCADE.has(g)).sort();
const puzzles = games.filter((g) => !ARCADE.has(g)).sort();
const arcadeRows = rows(arcade);
const puzzleRows = rows(puzzles);
writeFileSync(join(out, "board-sizes.md"), `# Board sizes on the header build (52 px)\n\nMeasured on this branch with the real header (practice round, 375×667 and 390×844). **today** is main's 60 px header (from the design record's table). ▼ = smaller than today.\n\nCounts over all measured boards and sizes: ${gained} larger, ${same} the same, **${shrunk} smaller**, ${missing} not measurable; ${offRecord} differ from the 52 px the design record predicted.\n\n## Arcade games\n\n${head}\n${arcadeRows}\n\n## Puzzles\n\n${head}\n${puzzleRows}\n`);
console.log(`larger ${gained}, same ${same}, smaller ${shrunk}, n/m ${missing}, off the record ${offRecord}`);
