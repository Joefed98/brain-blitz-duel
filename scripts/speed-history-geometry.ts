/** Separate proof of the original fixed-world surfaces, using unchanged recorded public deals. */
import { gunzipSync } from "node:zlib";
import { existsSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { arenaFits } from "./arcade-play-check";
import { freezeClock } from "./browser-load";
import { startSafeAreaServer } from "./safe-area-server";
import { openThemeScreen, CHROMIUM_PATHS } from "./theme-screens";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData } from "../src/lib/duel/types";

const entries: { game: string; puzzle: PuzzleData }[] = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/speed-redesign-legacy.json.gz")).toString()).entries;
const executablePath = CHROMIUM_PATHS.find(p => p && existsSync(p));
if (!executablePath) throw Error("Missing Chromium for historical Speed geometry");
const server = await startSafeAreaServer({cacheDir:"node_modules/.vite-speed-history",buildId:"speed-history"});
const browser = await chromium.launch({ executablePath });
const failures: string[] = [];
try {
  for (const game of ["tendrop","whack"] as const) {
    const puzzle = entries.find(e => e.game === game)?.puzzle;
    if (!puzzle || puzzle.type !== game || (puzzle.type === "tendrop" ? puzzle.tenRev !== 7 : puzzle.whackRev !== 6))
      throw Error("Missing historical " + game);
    const {pub} = splitPuzzle(puzzle);
    const {context,page} = await openThemeScreen(browser,server.origin,{
      name: game, mode:"practice", search:{page:game}, plain:true, waitMs:0,
      go: async p => {
        await p.clock.install();
        await p.locator("[data-game-page-play]").first().click({timeout:30000});
        await p.locator("[data-arcade-play] [data-game-stage]").first().waitFor({timeout:30000});
        await freezeClock(p);
        await p.waitForTimeout(600);
      },
    },{name:"390x700",w:390,h:700,scale:1},async ctx=>{
      await ctx.addInitScript(([g,deal])=>{
        let held: {puzzles?:Record<string,unknown>} | undefined;
        Object.defineProperty(window,"__harness",{
          configurable:true,get:()=>held,set:v=>{
            held=v;
            if(held?.puzzles) held.puzzles[g]=deal;
          },
        });
      },[game,pub] as const);
    });
    try {
      const problems:string[]=[];
      await arenaFits(page,game,problems,true);
      failures.push(...problems.map(p=>game+": "+p));
      console.log(game,problems);
    } finally { await context.close(); }
  }
} finally { await browser.close(); await server.close(); }
if(failures.length) throw Error(failures.join("\n"));
console.log("PASS historical Tenfall and Bonk fixed-world geometry");
