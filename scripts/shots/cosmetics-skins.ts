/**
 * The cosmetics audit's game pictures (24 Dec 2026, docs/audit-dec24/cosmetics.md): each game with a skin, world theme or
 * card back, on a live practice round, wearing each look in turn, in its 3D view and its 2D one. A tool, not a check.
 * The look stands in for the account's loadout (src/lib/skins/equipped.ts's own source); everything else is the app.
 *
 *   bunx vite dev --port 5390 --host 127.0.0.1    (first)
 *   bun scripts/shots/cosmetics-skins.ts [--url=http://127.0.0.1:5390] [--out=<dir>] [--tag=before] [--games=pool,racing]
 *       [--modes=3d,2d] [--looks=default,game-skin.cue-ball.neon-8-ball] [--size=390x844] [--jobs=3]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { CARD_BACK_IDS, GAME_SKIN_IDS, isSkinnableGame, WORLD_THEME_IDS } from "../../src/lib/arcade/skins/look";
import { CHROMIUM_PATHS } from "../theme-screens";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const URL_ = arg("url") ?? "http://127.0.0.1:5390";
const OUT = arg("out") ?? "screenshots/cosmetics-skins";
const TAG = arg("tag") ?? "before";
const [W, H] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
const MODES = (arg("modes") ?? "3d,2d").split(",");
const GAMES = (arg("games") ?? "minigolf,pool,freekick,racing,curling,pokersquares,tripeaks,pyramid,fivehands").split(",");
const LOOKS = arg("looks")?.split(",");
const CARDS = ["pokersquares", "tripeaks", "pyramid", "fivehands"];
/** How long after Ready each game's first still frame is up (software GL draws a 3D frame slowly). */
const SETTLE: Record<string, number> = { racing: 9000 };

interface Job {
  game: string;
  mode: string;
  look: string;
  slots: Record<string, string>;
}
const jobs: Job[] = [];
for (const game of GAMES)
  for (const mode of CARDS.includes(game) ? ["2d"] : MODES) {
    const looks: [string, Record<string, string>][] = [["default", {}]];
    if (isSkinnableGame(game)) {
      for (const id of GAME_SKIN_IDS[game]) looks.push([id, { [`game-skin:${game}`]: id }]);
      for (const id of WORLD_THEME_IDS[game]) looks.push([id, { [`world-theme:${game}`]: id }]);
    }
    if (CARDS.includes(game)) for (const id of CARD_BACK_IDS) looks.push([id, { "card-back": id }]);
    for (const [look, slots] of looks) if (!LOOKS || LOOKS.includes(look)) jobs.push({ game, mode, look, slots });
  }

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))),
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
async function shoot(job: Job) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true });
  await context.addInitScript(`window.__DUELZ_3D__ = ${JSON.stringify(job.mode === "3d" ? [job.game] : [])}; window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full"; window.__auditSlots = ${JSON.stringify(job.slots)};`);
  // Set the look's source for good: the app's own (no account here) never replaces it.
  await context.route("**/src/lib/skins/equipped.ts*", async (route) => {
    const res = await route.fetch();
    const body = await res.text();
    const swapped = body.replace(/let source = null;/, "let source = async () => window.__auditSlots;").replace(/function setGameLookSource\(fn\) \{/, "function setGameLookSource(fn) { return;");
    if (swapped === body) throw new Error("the look source was not found in equipped.ts");
    await route.fulfill({ response: res, body: swapped });
  });
  // No account and no database here: the app falls back as it does offline, without waiting on a refused host.
  await context.route(/supabase\.co/, (route) => route.abort());
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log(`  page error (${job.game} ${job.look}): ${e.message.split("\n")[0]}`));
  try {
    await page.goto(`${URL_}/practice?game=${job.game}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1000);
    await ready.click();
    await page.locator("[data-game-stage], [data-game-arena]").first().waitFor({ timeout: 60_000 });
    await page.waitForTimeout(SETTLE[job.game] ?? 7000);
    const name = job.look.replace(/^game-skin\.|^world-theme\./, "").replace(/[^a-z0-9]+/gi, "-");
    await page.screenshot({ path: `${OUT}/${job.game}-${job.mode}-${name}-${W}x${H}-${TAG}.png`, timeout: 60_000 });
    console.log(`${job.game} ${job.mode} ${job.look}`);
  } catch (error) {
    console.log(`FAILED ${job.game} ${job.mode} ${job.look}: ${String((error as Error).message).split("\n")[0]}`);
  }
  await context.close();
}
await Promise.all(Array.from({ length: Number(arg("jobs") ?? 3) }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await shoot(job);
}));
await browser.close();
