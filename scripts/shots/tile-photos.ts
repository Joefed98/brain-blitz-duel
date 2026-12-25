/**
 * The game tiles' photographs (24 Dec 2026; a tool, not a check): each game's tile and poster are cut from the real game,
 * mid-play, at the moment scripts/shots/tile-scenes/photoSpecs.ts names. This plays the game in the dev server (the looks
 * build's own recipes, scripts/shots/round-ends/<id>.ts, or a play of the spec's own), stages it as the spec says (the
 * screen's shape, the pieces set out, a 3D camera moved: tileStage.ts), photographs the whole screen into
 * .shots/tile-photos/ (never committed), and cuts the spec's square out of it into
 * scripts/shots/tile-scenes/photos/<type>.webp, which tile-scenes.ts then lights and exports.
 *
 * The photograph is taken at the size the poster needs: the screen is drawn so many times larger that the square is never
 * narrower than the poster's 1040 px (a small square enlarged afterwards is soft), and a 3D game is drawn at the full tier a
 * phone's GPU draws (the light tier this machine would get is 0.7 of the size, with no smoothing and no shadows).
 *
 *   bun scripts/shots/tile-photos.ts <type> [<type> …] [--url=<origin of a running dev server>] [--n=3] [--cut]
 *       [--shot=easy|expert|win] [--frames=<n>] [--strip=<tick>,<tick>…] [--raw=<dir for the whole-screen photographs>]
 *
 * --cut: only cut again from the last whole-screen photograph (after moving a spec's square). --shot looks at a moment
 * before its game has a spec, and --frames takes one photograph after another as an arcade run goes on: both write
 * .shots/tile-photos/<type>-<shot>-<k>.png and cut nothing (copy the one chosen to <type>.png, then --cut). --strip
 * photographs the whole proof run of an arcade game (its "win") at those sim ticks, to choose a spec's `at`. Deals are
 * the server's own, so a game taken again is another deal: look at its square again. Then:
 *   bun scripts/shots/tile-scenes.ts <type> … && TILE_POSTER=1 bun scripts/shots/tile-scenes.ts <type> …
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium, type Browser } from "playwright";

import { puzzleDef } from "../../src/lib/duel/catalogue";
import type { PuzzleType } from "../../src/lib/duel/types";
import { newRun, ready, startServer } from "./capture";
import { DRIVERS } from "./drivers";
import { exampleFor } from "./examples";
import { tickOnScreen, untilTick } from "./round-ends/liveDeal";
import type { Recipes } from "./round-ends/recipe";
import { PHOTO_SPECS, type PhotoSpec } from "./tile-scenes/photoSpecs";
import { PHOTO_PLAYS } from "./tilePhotoPlays";
import { STAGE_KIT } from "./tileStage";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const types = args.filter((a) => !a.startsWith("--")) as PuzzleType[];
const RAW = opt("raw") ?? ".shots/tile-photos";
const OUT = "scripts/shots/tile-scenes/photos";
const PHONE = [390, 844] as const;
/** The cut's side: the poster's own size. */
const SIDE = 1040;
const QUALITIES = [88, 82, 76, 70, 62];
const MAX_BYTES = 110_000;

const STRIP = (opt("strip") ?? "").split(",").filter(Boolean).map(Number);
const LOOK = (STRIP.length ? "win" : opt("shot")) as PhotoSpec["shot"];
const FRAMES = Number(opt("frames") ?? 1);
/** How many times its size the screen is drawn, so that the square is at least the poster's own size. */
const ratioOf = (spec: PhotoSpec) => Math.min(8, Math.max(2, Math.ceil(SIDE / spec.cut[2])));
/** Only looking: nothing is cut. */
const looking = LOOK !== undefined || FRAMES > 1;

type Page = Awaited<ReturnType<typeof newRun>>["page"];

/** A held puzzle: its timers do not fire and its wall clock stands still. */
const FREEZE = `
  { const later = window.setTimeout.bind(window), every = window.setInterval.bind(window), now = Date.now.bind(Date); let at = 0;
    const live = (fn, args) => () => { if (!window.__held && typeof fn === "function") fn(...args); };
    window.setTimeout = (fn, ms, ...args) => later(live(fn, args), ms);
    window.setInterval = (fn, ms, ...args) => every(live(fn, args), ms);
    Date.now = () => (window.__held ? (at ||= now()) : now()); }`;

/**
 * Before the app loads: full effects on this slow machine, canvases as sharp as the photograph (the app caps them at 2),
 * 3D at the full tier, the stage kit, and a held moment. An arcade run plays at ratio 1, to keep to its own speed;
 * `__held` then stops its clocks while the frames go on, so the last moment is drawn again at the photograph's ratio. A
 * puzzle's timers and clock stop with it too, so the round does not run out while it is staged.
 */
const init = (
  arcade: boolean,
  live?: number,
) => `window.__duelzEffects = "full"; window.__DUELZ_3D_FULL__ = true; window.__DUELZ_DESK_FRAME__ = false; window.__photoRatio = ${live ?? (arcade ? 1 : 0)};
  { const raf = window.requestAnimationFrame.bind(window), now = performance.now.bind(performance); let at = 0, t0 = 0;
    performance.now = () => (window.__held ? (at ||= now()) : now());
    window.requestAnimationFrame = (fn) => raf((t) => fn(window.__held ? (t0 ||= t) : t)); }
  ${STAGE_KIT}${arcade ? "" : FREEZE}`;

/** A module of the page with the spec's own words put in (a camera moved): in this browser only, never in the app. */
async function patched(context: Awaited<ReturnType<Browser["newContext"]>>, patch: NonNullable<PhotoSpec["patch"]>) {
  for (const [file, changes] of Object.entries(patch))
    await context.route(`**/${file}*`, async (route) => {
      const reply = await route.fetch();
      let body = await reply.text();
      for (const [from, to] of changes) {
        if (!body.includes(from)) throw new Error(`${file}: "${from}" has moved`);
        body = body.replace(from, to);
      }
      await route.fulfill({ response: reply, body });
    });
}

/** A browser whose pages are drawn at the photograph's own ratio, canvases too. */
const sharp = (browser: Browser, spec: PhotoSpec): Browser =>
  new Proxy(browser, {
    get: (b, key) => {
      if (key !== "newContext") return Reflect.get(b, key).bind(b);
      return async (options: Parameters<Browser["newContext"]>[0]) => {
        const context = await b.newContext({ ...options, deviceScaleFactor: opt("dpr") ? Number(opt("dpr")) : ratioOf(spec) });
        if (spec.patch) await patched(context, spec.patch);
        await context.route("**/src/lib/battery.ts*", async (route) => {
          const reply = await route.fetch();
          const body = await reply.text();
          const cap = "Math.min(dpr, MAX_CANVAS_RATIO)";
          if (!body.includes(cap)) throw new Error("battery.ts: the canvas cap has moved");
          await route.fulfill({
            response: reply,
            body: body.replace(cap, "(window.__photoRatio || dpr)"),
          });
        });
        return context;
      };
    },
  });

/** The arcade arena, opened out: the app keeps it to the phone's tall shape on a short, wide screen (styles.css). */
const wideArena = (wide: true | number) =>
  `[data-game-stage] [data-arena-slot] > [data-game-arena] { width: ${wide === true ? "100%" : `${wide}px`} !important; height: 100% !important }
   [data-arena-slot]::after { display: none !important }`;

/** Holds the arcade run where it is and has it drawn at the photograph's ratio. */
async function hold(page: Page, at?: number, live?: number): Promise<void> {
  await page.evaluate(
    async ([at, live]) => {
      const w = window as { __held?: boolean; __photoRatio?: number };
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      if (at !== undefined) {
        const clock = (await import(/* @vite-ignore */ "/src/lib/arcade/clock.ts" as string)) as {
          arcadeMsRemaining: (run: number) => number;
        };
        for (
          let i = 0;
          i < 30_000 && Math.round(((1e7 - clock.arcadeMsRemaining(1e7)) * 60) / 1000) < at;
          i++
        )
          await wait(3);
      }
      w.__held = true;
      if (live) return;
      w.__photoRatio = 0;
      window.dispatchEvent(new Event("resize"));
    },
    [at, live] as const,
  );
  await page.waitForTimeout(2500);
  const soft = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLCanvasElement>("[data-game-stage] canvas"))
      .filter((c) => c.clientWidth > 200)
      .map((c) => c.width / c.clientWidth),
  );
  if (soft.some((r) => r < 1.9))
    console.log(`  soft canvas: ${soft.map((r) => r.toFixed(1)).join(", ")}`);
}

async function take(
  browser: Browser,
  origin: string,
  type: PuzzleType,
  spec: PhotoSpec,
): Promise<void> {
  const shot = LOOK ?? spec.shot ?? "easy";
  const file = join(import.meta.dir, "round-ends", `${type}.ts`);
  const recipe = existsSync(file)
    ? ((await import(file)) as { default: Recipes }).default[shot]
    : undefined;
  const own = PHOTO_PLAYS[type];
  const driver = own || recipe ? undefined : DRIVERS[type];
  // A run held at a tick: every arcade game, and a puzzle drawn on the arcade engine (Bonk, Pull!) whose spec names one.
  const arcade = (puzzleDef(type).category === "arcade" || spec.at !== undefined) && !STRIP.length;
  const level = own ? (own.level ?? null) : (recipe?.level ?? null);
  const full = level ? null : exampleFor(type);
  const run = await newRun(sharp(browser, spec), origin, type, spec.size ?? PHONE, {
    level,
    seed: (own ?? recipe)?.seed?.(full) ?? driver?.seedMid?.(full),
    audit: (own ?? recipe)?.audit?.(full) ?? driver?.audit?.(full, "mid"),
    init: init(arcade, spec.live),
  });
  try {
    await ready(run);
    run.page.setDefaultTimeout(20_000);
    if (spec.wide) await run.page.addStyleTag({ content: wideArena(spec.wide) });
    const ctx = { page: run.page, puzzle: full, wait: (ms: number) => run.page.waitForTimeout(ms) };
    await (own ?? recipe)?.play?.(ctx);
    await driver?.partial?.(ctx);
    if (STRIP.length) {
      for (const at of STRIP) {
        await untilTick(run.page, at);
        writeFileSync(join(RAW, `${type}-strip-${at}.png`), await run.page.screenshot());
      }
      console.log(`${type}: at tick ${await tickOnScreen(run.page)} after the last`);
      return;
    }
    if (spec.until) await run.page.waitForFunction(spec.until, undefined, { polling: 30, timeout: 60_000 });
    if (spec.at === undefined) await run.page.waitForTimeout(spec.settleMs ?? 1500);
    if (!arcade && !looking)
      await run.page.evaluate(() => {
        (window as { __held?: boolean }).__held = true;
        for (const a of document.getAnimations()) a.pause();
      });
    if (arcade && !looking) await hold(run.page, spec.at, spec.live);
    if (spec.hide)
      await run.page.addStyleTag({ content: `${spec.hide}{visibility:hidden!important}` });
    if (spec.hideText)
      await run.page.evaluate((words) => {
        const re = new RegExp(`^(?:${words})$`);
        for (const el of Array.from(document.querySelectorAll<HTMLElement>("button")))
          if (re.test((el.innerText ?? "").trim()) || re.test(el.getAttribute("aria-label") ?? ""))
            el.style.setProperty("visibility", "hidden", "important");
      }, spec.hideText);
    if (spec.stage)
      await run.page.evaluate(`{ const { all, hide, hideText, put, css, lift } = window.__stage; ${spec.stage} }`);
    await run.page.waitForTimeout(spec.stage ? 600 : 100);
    if (!looking) writeFileSync(join(RAW, `${type}.png`), await run.page.screenshot());
    else
      for (let k = 0; k < FRAMES; k++)
        writeFileSync(join(RAW, `${type}-${shot}-${k}.png`), await run.page.screenshot());
  } finally {
    await run.close();
  }
}

async function cut(type: PuzzleType, spec: PhotoSpec): Promise<void> {
  const img = await loadImage(join(RAW, `${type}.png`));
  const k = img.width / (spec.size ?? PHONE)[0];
  const [x, y, side] = spec.cut;
  const canvas = createCanvas(SIDE, SIDE);
  const c = canvas.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.fillStyle = "#06080F";
  c.fillRect(0, 0, SIDE, SIDE);
  c.drawImage(
    img,
    -x * (SIDE / side),
    -y * (SIDE / side),
    (img.width / k) * (SIDE / side),
    (img.height / k) * (SIDE / side),
  );
  // A square that runs past the screen's foot (flippers, a paddle) ends softly, in the dark band.
  const foot = (img.height / k - y) * (SIDE / side);
  if (foot < SIDE) {
    const fade = c.createLinearGradient(0, foot - SIDE * 0.14, 0, foot);
    fade.addColorStop(0, "rgba(6,8,15,0)");
    fade.addColorStop(1, "rgba(6,8,15,1)");
    c.fillStyle = fade;
    c.fillRect(0, foot - SIDE * 0.14, SIDE, SIDE * 0.14 + 1);
  }
  let webp: Buffer | null = null;
  for (const q of QUALITIES) {
    webp = await canvas.encode("webp", q);
    if (webp.length <= MAX_BYTES) break;
  }
  writeFileSync(join(OUT, `${type}.webp`), webp!);
  console.log(`${type}: cut ${side} px at ${x}, ${y} (${Math.round(webp!.length / 1024)} KB)`);
}

mkdirSync(RAW, { recursive: true });
mkdirSync(OUT, { recursive: true });
const missing = looking ? [] : types.filter((t) => !PHOTO_SPECS[t]);
if (!types.length || missing.length) {
  console.log(
    missing.length ? `no spec in photoSpecs.ts for ${missing.join(", ")}` : "name a game id",
  );
  process.exit(1);
}
let failed = 0;
if (!args.includes("--cut")) {
  const { origin, proc } = await startServer();
  const browser = await chromium.launch({
    executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium",
  });
  const queue = [...types];
  const work = async () => {
    for (let type = queue.shift(); type; type = queue.shift())
      try {
        await take(browser, origin, type, PHOTO_SPECS[type] ?? { cut: [0, 0, 390] });
        if (!looking) await cut(type, PHOTO_SPECS[type]!);
        else console.log(`${type}: looked`);
      } catch (error) {
        failed++;
        console.log(`${type}: ${String((error as Error).message ?? error).split("\n")[0]}`);
      }
  };
  await Promise.all(Array.from({ length: Number(opt("n") ?? 3) }, work));
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
} else for (const type of types) await cut(type, PHOTO_SPECS[type]!);
process.exit(failed ? 1 : 0);
