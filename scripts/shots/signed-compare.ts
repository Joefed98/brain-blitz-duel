/**
 * The December 2026 looks build's one command (a tool, not a check): your built game beside its signed pictures.
 *
 *   bun scripts/shots/signed-compare.ts <id> [<id> ...]
 *       [--only=easy,expert,win,loss-clock,...] [--sizes=375x667,390x844] [--url=<origin of a running dev server>]
 *       [--unpack] (only fetch the signed pictures)  [--refresh] (fetch the pack again first)  [--3d] (3D views at the full tier)
 *
 * 1. Unpacks the game's signed folder from origin/claude/signed-pack-dec24 to docs/design/signed-dec-2026/<id>/, which it
 *    lists in .git/info/exclude: the pack is never committed.
 * 2. Captures the built game at both sizes: mid-play on Easy and Expert, the win, each loss its outcomes.data.ts entry
 *    names, and the performance box after each.
 * 3. Lays each beside its signed picture in docs/design/build-sheets-dec-2026/<id>/ and starts README.md there, where every
 *    difference is written down.
 *
 * Real play comes from scripts/shots/round-ends/<id>.ts (recipe.ts) and the shots drivers; see recipe.ts for what happens
 * without. A game with no `roundEnd` yet gets its two look sheets and a note.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

import { chromium, type Browser, type Page } from "playwright";

import { puzzleInfo } from "../../src/lib/duel/catalogue";
import { gameDisplayName, GAME_DISPLAY_NAMES } from "../../src/lib/duel/gameNames";
import type { PuzzleType } from "../../src/lib/duel/types";
import { OUTCOMES } from "../../src/lib/roundEnd/outcomes.data";
import { newRun, ready, REVEAL, startServer } from "./capture";
import { DRIVERS } from "./drivers";
import { exampleFor } from "./examples";
import type { Recipe, Recipes } from "./round-ends/recipe";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const flag = (name: string) => args.includes(`--${name}`);
const games = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",");
const ONLY = opt("only")?.split(",");
const PACK_REF = "origin/claude/signed-pack-dec24";
const PACK = "docs/design/signed-dec-2026";
const SHEETS = "docs/design/build-sheets-dec-2026";
const git = (...a: string[]) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] }).trim();

// ---------------------------------------------------------------------------------------------------- the signed pack

/** The game's signed folder in the working tree, ignored by git; false when the pack does not have it. */
function unpack(id: string): boolean {
  const exclude = git("rev-parse", "--git-path", "info/exclude");
  if (!existsSync(exclude) || !readFileSync(exclude, "utf8").split("\n").includes(`${PACK}/`)) appendFileSync(exclude, `\n${PACK}/\n`);
  if (existsSync(join(PACK, id)) && !flag("refresh")) return true;
  const has = () => {
    try {
      return git("ls-tree", "--name-only", PACK_REF, `${PACK}/${id}`) !== "";
    } catch {
      return false;
    }
  };
  if (flag("refresh") || !has())
    try {
      git("fetch", "--depth=1", "origin", `+refs/heads/claude/signed-pack-dec24:refs/remotes/${PACK_REF}`);
    } catch {
      console.log("could not fetch the signed pack; using what is here");
    }
  if (!has()) return false;
  const tar = execFileSync("git", ["archive", PACK_REF, `${PACK}/${id}`], { maxBuffer: 1 << 29 });
  execFileSync("tar", ["-x"], { input: tar });
  return true;
}

const IMAGE = /\.(png|jpe?g|webp)$/i;
function images(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .flatMap((f) => (statSync(join(dir, f)).isDirectory() ? images(join(dir, f)) : [join(dir, f)]))
    .filter((f) => IMAGE.test(f))
    .sort();
}

/** The size a signed file's name gives, or null (a sheet, or a file named without one). */
function sizeOf(file: string): string | null {
  const name = file.split("/").pop()!;
  if (/375x667|[-_]375\b/.test(name)) return "375x667";
  if (/390x844|[-_]390\b/.test(name)) return "390x844";
  return null;
}

/** The words that find a picture in the pack, best first. The pack's own names differ from game to game. */
function wanted(shot: string): RegExp[] {
  if (shot === "easy") return [/easy/i, /mid/i, /start/i];
  if (shot === "expert") return [/expert/i, /mid/i];
  if (shot === "win") return [/win/i];
  const cause = shot.slice("loss-".length);
  return cause === "clock" ? [/loss[-_]?(clock|time)/i, /(clock|time)/i, /loss(?![-_][a-z])/i, /loss/i] : [new RegExp(cause, "i")];
}

/** Games whose look was signed again after the full set: the later picture that shows each level's moment. */
const LATER_LOOK: Record<string, Record<string, RegExp>> = {
  freekick: { easy: /-mid/, expert: /-mid/ },
  racing: { easy: /park/, expert: /ridge/ },
  downhill: { easy: /turn1/, expert: /turn2/ },
  slipstream: { easy: /mid/, expert: /mid/ },
};

/** The signed picture of a shot at a size, else the sheets that hold it. */
function signedFor(id: string, folder: "look" | "finish" | "box", shot: string, size: string): { file: string; sheet: boolean }[] {
  const all = images(join(PACK, id, folder)).filter((f) => !/before|current|beside/i.test(f));
  const plain = folder === "look" ? all.filter((f) => !/win|loss|finish/i.test(f.split("/").pop()!)) : all;
  const sized = plain.filter((f) => sizeOf(f) === size);
  const later = folder === "look" ? LATER_LOOK[id]?.[shot] : undefined, newest = later && sized.find((f) => !f.includes("full-set") && later.test(f));
  if (newest) return [{ file: newest, sheet: false }];
  for (const word of wanted(shot)) {
    const hit = sized.filter((f) => word.test(f.split("/").pop()!));
    // The last version of a picture that was drawn again ("loss-375x667-v3").
    if (hit.length) return [{ file: hit.at(-1)!, sheet: false }];
  }
  const sheets = plain.filter((f) => sizeOf(f) === null);
  if (sheets.length) return sheets.slice(0, 2).map((file) => ({ file, sheet: true }));
  return sized.slice(0, 1).map((file) => ({ file, sheet: true }));
}

// ---------------------------------------------------------------------------------------------------- the built game

interface Shot {
  image: string;
  caption: string;
}

const uri = (b: Buffer, type = "png") => `data:image/${type};base64,${b.toString("base64")}`;
const shoot = async (page: Page) => uri(await page.screenshot());

/** The live round-end moment, read from the app's own module. */
const moment = (page: Page, id: string) =>
  page.evaluate(async (type) => {
    const m = (await import(/* @vite-ignore */ "/src/lib/roundEnd/moment.ts")) as typeof import("../../src/lib/roundEnd/moment");
    const now = m.roundEndNow(type);
    return now ? { phase: now.phase, ms: now.ms, age: performance.now() - now.startedAt, outcome: now.outcome.result === "win" ? "win" : `loss-${now.outcome.cause}` } : null;
  }, id);

async function recipesOf(id: string): Promise<Recipes> {
  const file = join(import.meta.dir, "round-ends", `${id}.ts`);
  return existsSync(file) ? ((await import(file)) as { default: Recipes }).default : {};
}

/** Mid-play at a level. */
async function captureLook(browser: Browser, origin: string, id: PuzzleType, size: string, level: "easy" | "expert", recipe: Recipe | undefined): Promise<Shot> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const full = recipe && !recipe.level ? exampleFor(id) : null;
  const run = await newRun(browser, origin, id, [w, h], { level: recipe && !recipe.level ? null : level, seed: recipe?.seed?.(full), audit: recipe?.audit?.(full) });
  try {
    await ready(run);
    if (recipe?.play) await recipe.play({ page: run.page, puzzle: full, wait: (ms) => run.page.waitForTimeout(ms) });
    await run.page.waitForTimeout(1500);
    return { image: await shoot(run.page), caption: `built, ${size}${recipe ? "" : " (as dealt)"}` };
  } finally {
    await run.close();
  }
}

/**
 * A whole race stepped frame by frame takes a software-drawn 3D page a quarter of an hour. While `__QUIET__` is on, nothing is
 * painted (the game, its rules and its view all run, and what is painted once was painted before); it is off again before
 * anything is shot.
 */
const QUIET_PAINT = `(() => {
  const P = WebGL2RenderingContext.prototype;
  for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
    const draw = P[n];
    P[n] = function (...a) { if (!window.__QUIET__) return draw.apply(this, a); };
  }
})();`;
const quiet = (page: Page, on: boolean) => page.evaluate((v) => void ((window as unknown as { __QUIET__: boolean }).__QUIET__ = v), on);

/** One end: the finish half way and settled, and the box with everything counted. */
async function captureEnd(browser: Browser, origin: string, id: PuzzleType, size: string, shot: string, recipe: Recipe | undefined, driven = true): Promise<{ finish: Shot[]; box: Shot | null; note: string | null }> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const full = exampleFor(id);
  const driver = DRIVERS[id];
  const solves = driven && !recipe && shot === "win" && Boolean(driver?.solve);
  const asked = !recipe && !solves;
  const run = await newRun(browser, origin, id, [w, h], {
    clock: true,
    level: recipe?.level ?? null,
    seed: recipe ? recipe.seed?.(full) : solves ? driver!.seedNearSolved?.(full) ?? driver!.seedMid?.(full) : driver?.seedMid?.(full),
    audit: recipe ? recipe.audit?.(full) : driver?.audit?.(full, solves ? "solve" : "mid"),
    init: `${QUIET_PAINT}${asked ? `window.__DUELZ_ROUND_END__ = ${JSON.stringify(shot === "win" ? "win" : shot.slice(5))};` : ""}`,
  });
  const { page } = run;
  try {
    await ready(run);
    const ctx = { page, puzzle: full, wait: (ms: number) => page.waitForTimeout(ms) };
    page.setDefaultTimeout(8000);
    if (recipe) await recipe.play?.(ctx);
    else {
      const begun = driver?.partial && (!solves || !(driver.seedNearSolved || driver.solveFromStart)) ? driver.partial(ctx) : null;
      // An end that is only asked for does without the driver's moves when they no longer fit the game's board.
      if (solves) await begun;
      else await begun?.catch(() => {});
      if (solves) await driver!.solve!(ctx);
    }
    // The end itself: at once after a solve or a played end, else as the clock runs out.
    let now = await moment(page, id);
    const settled = Date.now() + (asked ? 0 : 6000);
    while (!now && Date.now() < settled) {
      await page.waitForTimeout(40);
      now = await moment(page, id);
    }
    // A puzzle's clock can jump to its end; an arcade run is stepped there, because its sim has to play out to have an end.
    const arcade = puzzleInfo(id).category === "arcade";
    if (!now && !arcade) await page.clock.fastForward(200_000);
    if (arcade && !now) await quiet(page, true);
    for (let i = 0; i < 700 && !now; i++) {
      await page.clock.runFor(arcade ? 500 : 250);
      now = await moment(page, id);
      if (!now && (await page.locator(REVEAL).count())) return { finish: [], box: null, note: "the round ended with no finish (nothing registered, or an outcome of null)" };
    }
    if (!now) return { finish: [], box: null, note: "the round did not end inside the tool's wait" };
    await quiet(page, false);
    const got = now.outcome;
    // The page's clock stands still from here and is moved by hand, so every run shows the same frames.
    for (let ahead = 250; ; ahead *= 2) {
      // On a busy machine the clock can pass the moment it was asked to stop at.
      const stopped = await page.clock.pauseAt(await page.evaluate((ms) => Date.now() + ms, ahead)).then(() => true, (e) => (ahead > 2000 ? Promise.reject(e) : false));
      if (stopped) break;
    }
    const how = asked ? "asked for" : "played";
    const age = (await moment(page, id))?.age ?? 0;
    await page.clock.runFor(Math.max(0, Math.round(now.ms * 0.5 - age)));
    const half = await shoot(page);
    await page.clock.runFor(Math.max(0, Math.round(now.ms * 0.5 - Math.max(0, age - now.ms * 0.5)) - 100));
    const end = await shoot(page);
    const box = page.locator("[data-round-end-box]");
    for (let i = 0; i < 100 && (await box.getAttribute("data-stage", { timeout: 50 }).catch(() => null)) !== "ready"; i++) {
      await page.clock.runFor(100);
      await page.waitForTimeout(20);
    }
    return {
      finish: [
        { image: half, caption: `built, ${size}, half way (${how})` },
        { image: end, caption: `built, ${size}, settled` },
      ],
      box: (await box.count()) ? { image: await shoot(page), caption: `built, ${size} (${how})` } : null,
      note: got === shot ? null : `asked for ${shot}, the game answered ${got}`,
    };
  } catch (error) {
    if (!solves) throw error;
    const again = await captureEnd(browser, origin, id, size, shot, recipe, false);
    return { ...again, note: again.note ?? "the shots driver could not solve it, so the win was asked for" };
  } finally {
    await run.close();
  }
}

// ---------------------------------------------------------------------------------------------------- the sheets

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
interface Row {
  size: string;
  built: Shot[];
  signed: { file: string; sheet: boolean }[];
}

/** One JPEG: a row a size, the built frames first, the signed picture at the same height; whole sheets once, underneath. */
async function layOut(browser: Browser, out: string, title: string, rows: Row[]): Promise<void> {
  const cell = (img: string, caption: string, style: string) => `<figure><figcaption>${esc(caption)}</figcaption><img style="${style}" src="${img}"></figure>`;
  const file = (f: string) => uri(readFileSync(f), extname(f).slice(1).replace("jpg", "jpeg"));
  const whole = [...new Set(rows.flatMap((r) => r.signed.filter((s) => s.sheet).map((s) => s.file)))];
  const html = `<!doctype html><style>body{margin:0;background:#04060C;color:#EEF2FF;font:600 14px system-ui,sans-serif}h1{font-size:20px;margin:16px 20px 4px}.row{display:flex;gap:18px;padding:10px 20px;align-items:flex-start}figure{margin:0}figcaption{margin-bottom:6px;color:#E2C07A;white-space:nowrap}img{display:block;border:1px solid #223058}</style>
<div id="all" style="display:inline-block"><h1>${esc(title)}</h1>
${rows
  .map((r) => {
    const h = Number(r.size.split("x")[1]);
    const own = r.signed.filter((s) => !s.sheet);
    return `<div class="row">${r.built.map((b) => cell(b.image, b.caption, `height:${h}px`)).join("")}${own.map((s) => cell(file(s.file), `SIGNED: ${s.file.slice(PACK.length + 1)}`, `height:${h}px`)).join("")}${r.signed.length ? "" : "<p>No signed picture in the pack</p>"}</div>`;
  })
  .join("")}
${whole.map((f) => `<div class="row">${cell(file(f), `SIGNED SHEET: ${f.slice(PACK.length + 1)}`, "max-width:1600px")}</div>`).join("")}</div>`;
  const page = await browser.newPage({ viewport: { width: 2600, height: 900 } });
  try {
    await page.setContent(html);
    await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete));
    await page.locator("#all").screenshot({ path: out, type: "jpeg", quality: 86 });
  } finally {
    await page.close();
  }
}

async function compare(browser: Browser, origin: string, id: PuzzleType): Promise<void> {
  const dir = join(SHEETS, id);
  mkdirSync(dir, { recursive: true });
  const recipes = await recipesOf(id);
  const rule = (OUTCOMES as Record<string, { losses: readonly string[] }>)[id];
  const shots = ["easy", "expert", "win", ...(rule?.losses ?? ["clock"]).map((c) => `loss-${c}`)].filter((s) => !ONLY || ONLY.includes(s));
  const made: string[] = [];
  const notes: string[] = [];
  // Two shots at a time: enough to be quick, few enough that a software-drawn page keeps its frames.
  const queue = [...shots];
  const work = async () => {
    for (let shot = queue.shift(); shot; shot = queue.shift()) {
      const recipe = recipes[shot as keyof Recipes];
      const looks: Row[] = [];
      const finishes: Row[] = [];
      const boxes: Row[] = [];
      for (const size of SIZES) {
        try {
          if (shot === "easy" || shot === "expert") looks.push({ size, built: [await captureLook(browser, origin, id, size, shot, recipe)], signed: signedFor(id, "look", shot, size) });
          else {
            const end = await captureEnd(browser, origin, id, size, shot, recipe);
            if (end.note) notes.push(`${shot} at ${size}: ${end.note}`);
            if (end.finish.length) finishes.push({ size, built: end.finish, signed: signedFor(id, "finish", shot, size) });
            if (end.box) boxes.push({ size, built: [end.box], signed: signedFor(id, "box", shot, size) });
          }
        } catch (error) {
          notes.push(`${shot} at ${size}: ${String((error as Error).message ?? error).split("\n")[0]}`);
        }
      }
      for (const [kind, rows] of [["look", looks], ["finish", finishes], ["box", boxes]] as const) {
        if (!rows.length) continue;
        const name = `${kind}-${shot}.jpg`;
        await layOut(browser, join(dir, name), `${gameDisplayName(id)}: ${kind}, ${shot}`, rows);
        made.push(name);
      }
      console.log(`${id}: ${shot} done`);
    }
  };
  await Promise.all([work(), work()]);
  // The differences table: a row a sheet, added to what the session has already written.
  const readme = join(dir, "README.md");
  const written = existsSync(readme)
    ? readFileSync(readme, "utf8").trimEnd()
    : `# ${gameDisplayName(id)} (\`${id}\`): build beside its signed pictures\n\nMade by \`bun scripts/shots/signed-compare.ts ${id}\`. Every difference, however small, or "none".\n\n| Sheet | Differences at 375x667 | Differences at 390x844 |\n| --- | --- | --- |`;
  const fresh = made.sort().filter((m) => !written.includes(`(${m})`));
  writeFileSync(readme, `${[written, ...fresh.map((m) => `| [${m}](${m}) |  |  |`)].join("\n")}\n`);
  console.log(`${id}: ${made.length} sheet(s) in ${dir}${notes.length ? `\n  ${notes.join("\n  ")}` : ""}`);
}

if (!games.length || games.some((g) => !(g in GAME_DISPLAY_NAMES))) {
  console.log(`name a game id, for example: bun scripts/shots/signed-compare.ts tilt${games.length ? ` (unknown: ${games.filter((g) => !(g in GAME_DISPLAY_NAMES)).join(", ")})` : ""}`);
  process.exit(1);
}
for (const id of games) console.log(unpack(id) ? `${id}: signed pictures in ${PACK}/${id}` : `${id}: not in the signed pack yet (its sheets show the build alone)`);
if (!flag("unpack")) {
  const { origin, proc } = await startServer();
  const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
  try {
    // The first deal compiles the whole generator (about a minute): once, before the shots are timed.
    const warm = await newRun(browser, origin, games[0]!, [390, 844], {});
    await warm.close();
    for (const id of games) await compare(browser, origin, id);
  } finally {
    await browser.close();
    if (proc?.pid) process.kill(-proc.pid);
  }
}
