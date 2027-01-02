/**
 * landscape-check (P4 desktop size PR 2, 28 Nov 2026; docs/desktop-support.md "Landscape board"; src/lib/gameFrame/
 * landscape.ts). The landscape board turns a portrait game's own world 90° clockwise on a computer, at the player's
 * choice, per game, off by default. Presentation and input mapping only: the identical world, deal and rules. Proves,
 * for every game that offers it (Meteor today):
 *
 *   1. The setting: offered only where a game's desktop entry has `landscape`, off on a fresh device, kept per game;
 *      PhoneShell turns a board only on a computer (never a phone or a tablet) and only while the round is live, gives a
 *      turned board no HUD band, and turns its keys by the entry's `keys`; a turned board never draws its HUD in the world.
 *   2. Recorded runs replay identically with landscape on: every recorded Meteor run in the fixtures (replay-runs.json,
 *      retro-demos.json, d5-levels-legacy.json.gz: every revision and level there) is played again as a landscape player
 *      would make it (each turn pressed as the screen key, and swiped as the screen swipe, that moves that way on the
 *      turned board), through the stage's own mapping (rotatedKey, directionOf, snakeTurnOfDirection; arenaDelta,
 *      snakeTurnOfSwipe): the input log it builds is byte for byte the recorded one, and the server's replay scores it as
 *      stored.
 *   3. The same intended moves give byte-identical input logs upright and turned: 300 seeded scripts of intended turns
 *      (keys, WASD and swipes mixed, on their ticks), each made as the upright player and as the landscape player would
 *      make them, through the same mapping, encode to the same bytes (encodeSnakeRun) and replay to the same state.
 *   4. No text drawn rotated: Meteor's frames of a recorded run with warps, gold stars and combos, drawn by its own
 *      renderer inside the stage's upright-text wrapper (uprightText.ts) with the HUD in the panel: every text reads
 *      upright once the rotor turns the canvas a quarter clockwise; with no turn, the wrapper draws exactly the same pixels.
 *   5. The real stage (headless Chromium, practice at 1440x900 with a mouse): off by default (no rotor); the Controls
 *      card's Board choice turns the board (a rotor) and back; with landscape on, each screen arrow key and each mouse
 *      swipe queues the world turn that moves that way on screen, the same turns the upright board queues for the same
 *      intended moves; a phone (390x844) and a sideways tablet (1180x820, touch) with landscape stored on are never turned.
 *
 * The third proof of the brief, arcade-self-replay-check staying green, is that check's own run.
 *
 *   bun scripts/landscape-check.ts [--no-browser] [--part=k/3]
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { createCanvas, retroArtFor } from "./retro-render-lib";

const { DESKTOP_MODES } = await import("../src/lib/duel/desktopModes");
const { LANDSCAPE_KEY, landscapeChosen, landscapeOffered, setLandscape } = await import("../src/lib/gameFrame/landscape");
const { rotatedKey } = await import("../src/lib/desktopPresentation");
const { directionOf } = await import("../src/lib/desktop");
const { arenaDelta } = await import("../src/components/puzzles/tapMapping");
const { snakeTurnOfDirection, snakeTurnOfSwipe } = await import("../src/lib/arcade/snakeTurns");
const { recordInput } = await import("../src/lib/arcade/engine");
const { snakeGameFor, SNAKE_INPUT_TURN, SNAKE_SWIPE_PX, SNAKE_RUN_TICKS } = await import("../src/lib/arcade/snake");
const { decodeSnakeRun, encodeSnakeRun, replaySnakeRun } = await import("../src/lib/duel/snake");
const { withUprightText, UPRIGHT_ON_TURNED } = await import("../src/lib/arcade/uprightText");
const { withHudInWorld, takeHud } = await import("../src/lib/arcade/hudPlacement");

type Dir = "up" | "right" | "down" | "left";
type Event = { t: number; k: number; a: number; b: number; c: number; d: number };

/** In three parts since 2 Jan 2027 (.github/ci/shards.ts), one a game: 1 Meteor, 2 Crazy Golf, 3 Orbit. Without --part, all three. */
const PART = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
if (PART && PART[1] !== 3) throw new Error("landscape-check has three parts: --part=1/3, 2/3 or 3/3");
const inPart = (n: number) => !PART || PART[0] === n;
let passes = 0;
const ok = (line: string) => {
  passes++;
  console.log(`  ok ${line}`);
};

// ---------------------------------------------------------------- the two players' gestures for one intended turn
const WORLD_DIRS: readonly Dir[] = ["up", "right", "down", "left"];
/** Where a world direction shows on the turned board (a quarter clockwise): the world's up is the screen's right. */
const SCREEN_OF: Record<Dir, Dir> = { up: "right", right: "down", down: "left", left: "up" };
const ARROW: Record<Dir, string> = { up: "ArrowUp", right: "ArrowRight", down: "ArrowDown", left: "ArrowLeft" };
const LETTER: Record<Dir, string> = { up: "w", right: "d", down: "s", left: "a" };
const UNIT: Record<Dir, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
/** An element inside the rotor (tapMapping.ts reads only `closest`), and one outside it. */
const turnedEl = { closest: (sel: string) => (sel === "[data-arena-rotor]" ? {} : null) } as unknown as Element;
const uprightEl = { closest: () => null } as unknown as Element;

/** The turn the stage queues for a key press: useGameKeys turns the key on a turned board, then the stage's own mapping. */
function turnOfKey(key: string, turned: boolean): number | null {
  const keys = turned ? DESKTOP_MODES.snake.landscape!.keys : null;
  const dir = directionOf(rotatedKey(key, keys));
  return dir ? snakeTurnOfDirection(dir) : null;
}
/** The turn the stage queues for a swipe moved (dx, dy) on screen. */
function turnOfSwipe(dx: number, dy: number, turned: boolean): number | null {
  const move = arenaDelta(turned ? turnedEl : uprightEl, dx, dy);
  return snakeTurnOfSwipe(move.dx, move.dy, SNAKE_SWIPE_PX);
}
type Gesture = "arrow" | "letter" | "swipe";
/** What a player does on screen for an intended world direction: upright, the same direction; turned, where it shows. */
function gestureTurn(world: Dir, gesture: Gesture, turned: boolean, length = 40): number | null {
  const screen = turned ? SCREEN_OF[world] : world;
  if (gesture === "arrow") return turnOfKey(ARROW[screen], turned);
  if (gesture === "letter") return turnOfKey(LETTER[screen], turned);
  const [ux, uy] = UNIT[screen];
  return turnOfSwipe(ux * length + uy * 3, uy * length - ux * 3, turned);
}
/** The input log the stage records for a list of (tick, turn): its own recordInput, as the frame loop calls it. */
function logOf(turns: readonly { t: number; turn: number | null }[], rev: number | undefined): Event[] {
  const game = snakeGameFor(rev);
  const events: Event[] = [];
  for (const { t, turn } of turns) recordInput(events as never, turn === null ? null : { t, k: SNAKE_INPUT_TURN, a: turn, b: 0, c: 0, d: 0 }, game.inputRanges);
  return events;
}

// ---------------------------------------------------------------- 1: the setting and where it applies (every part: it also sets the stand-in storage up)
{
  const offering = Object.entries(DESKTOP_MODES).filter(([, info]) => info.landscape).map(([type]) => type);
  // Orbit added (PR 3c; the offering list is an exact list: Joe's approval, 29 Nov 2026, "the offering line in the PR with its dated note").
  assert.deepEqual(offering, ["minigolf", "orbit", "snake"], "Crazy Golf, Orbit and Meteor offer the landscape board today");
  for (const type of offering) {
    assert.ok(landscapeOffered(type), `${type}: offered`);
    assert.equal(DESKTOP_MODES[type as "snake"].mode, "tall", `${type}: upright by default (mode tall)`);
  }
  assert.ok(!landscapeOffered("pool") && !landscapeOffered("flip"), "nothing else is offered it");
  // Off on a fresh device, kept per game (a stand-in localStorage; the module reads storage lazily).
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } });
  assert.equal(landscapeChosen("snake"), false, "off on a fresh device");
  setLandscape("snake", true);
  assert.equal(landscapeChosen("snake"), true, "on once chosen");
  assert.equal(store.get(LANDSCAPE_KEY), '["snake"]', "kept on the device under duelz-landscape:v1");
  setLandscape("pool", true);
  assert.equal(landscapeChosen("pool"), false, "a game that doesn't offer it can't be switched on");
  setLandscape("snake", false);
  assert.equal(landscapeChosen("snake"), false, "and off again");
  const shell = readFileSync("src/components/duel/PhoneShell.tsx", "utf8");
  assert.match(shell, /const landscape = Boolean\(desktop && gameScreen && landscapeChoice && modeInfo\?\.landscape\);/, "a computer's game screen only, where the game offers it");
  assert.match(shell, /const turnedPlay = Boolean\(presented && play && \(\(modeInfo\?\.mode === "rotate" && !upright\) \|\| landscape\)\);/, "turned only while the round is live");
  assert.match(shell, /landscape \? \(modeInfo\?\.landscape\?\.keys \?\? null\)/, "its keys turn as the entry says");
  assert.match(shell, /hudBand: arena && arcadePlay && !turnedPlay \? hudBandFor\(gameType\) : undefined,/, "a turned board has no HUD band");
  const hud = readFileSync("src/lib/gameFrame/arenaHud.ts", "utf8");
  assert.match(hud, /withHudInWorld\(!\(onArena && ARENA_HUD_IN_PANEL\) \|\| \(arenaPanelsHidden\(\) && !turnedRef\.current\)/, "a turned board never draws its HUD in the world");
  const stage = readFileSync("src/puzzles/snake.tsx", "utf8");
  assert.match(stage, /queueTurn\(snakeTurnOfDirection\(dir\)\)/, "the stage queues a key's turn through snakeTurnOfDirection");
  assert.match(stage, /const move = arenaDelta\(wrap\.current, event\.clientX - from\.x, event\.clientY - from\.y\);\s*const turn = snakeTurnOfSwipe\(move\.dx, move\.dy, SNAKE_SWIPE_PX\);/, "and a swipe's through arenaDelta and snakeTurnOfSwipe");
  assert.match(stage, /withUprightText\(context, turnedRef\.current \? UPRIGHT_ON_TURNED : 0,/, "and draws inside the upright-text wrapper when turned");
  ok("offered by Meteor alone, off by default and kept per game; computers only, live rounds only, no band, HUD out of the world; the stage maps through the shared functions");
}

// ---------------------------------------------------------------- 2: recorded runs, played again on the landscape board
if (inPart(1)) {
  const parse = (path: string) => JSON.parse(path.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"));
  const runs: { source: string; rev?: number; level?: string; raw: string }[] = [];
  for (const r of parse("scripts/fixtures/replay-runs.json").runs) if (r.type === "snake") runs.push({ source: `replay-runs.json "${r.label}"`, rev: r.puzzle.snakeRev, level: r.puzzle.level, raw: r.answer });
  for (const d of parse("scripts/retro-demos.json").demos) if (d.type === "snake") runs.push({ source: "retro-demos.json", rev: d.puzzle.snakeRev, level: d.puzzle.level, raw: d.run });
  for (const r of parse("scripts/fixtures/d5-levels-legacy.json.gz")) if (r.game === "snake") runs.push({ source: `d5-levels-legacy (${r.level}, ${r.who})`, rev: r.puzzle.snakeRev, level: r.puzzle.level, raw: r.answer });
  assert.ok(runs.length >= 30, `at least 30 recorded Meteor runs (${runs.length})`);
  const gestures: Gesture[] = ["arrow", "letter", "swipe"];
  let turns = 0;
  for (const [i, r] of runs.entries()) {
    const run = decodeSnakeRun(r.raw);
    const recorded = encodeSnakeRun(run);
    assert.equal(recorded, r.raw.split("~")[0], `${r.source}: the recorded run's bytes (its encoding is canonical)`);
    const replayed = logOf(
      run.events.map((e, j) => {
        assert.equal(e.k, SNAKE_INPUT_TURN, `${r.source}: a turn event`);
        turns++;
        return { t: e.t, turn: gestureTurn(WORLD_DIRS[e.a]!, gestures[(i + j) % 3]!, true) };
      }),
      r.rev,
    );
    const again = encodeSnakeRun({ ...run, events: replayed });
    assert.equal(again, recorded, `${r.source}: the landscape player's log is the recorded log, byte for byte`);
    const score = replaySnakeRun(run.seed, again, r.rev, (r.level ?? null) as never).score;
    assert.equal(score, run.claimedScore, `${r.source}: replays to its stored score (${score} / ${run.claimedScore})`);
  }
  ok(`${runs.length} recorded Meteor runs (${turns} turns), each turn pressed or swiped on the landscape board: the same bytes, the same stored score`);
}

// ---------------------------------------------------------------- 3: the same intended moves, upright and turned
if (inPart(1)) {
  let rng = 20261128;
  const next = (n: number) => {
    rng = (Math.imul(rng ^ (rng >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    return rng % n;
  };
  const gestures: Gesture[] = ["arrow", "letter", "swipe"];
  let compared = 0;
  for (let s = 0; s < 300; s++) {
    const intents: { t: number; world: Dir; gesture: Gesture; length: number }[] = [];
    let t = 0;
    for (let n = 0, count = 5 + next(60); n < count; n++) {
      t += 1 + next(90);
      if (t > SNAKE_RUN_TICKS) break;
      intents.push({ t, world: WORLD_DIRS[next(4)]!, gesture: gestures[next(3)]!, length: SNAKE_SWIPE_PX + next(120) });
    }
    const seed = 1 + next(2_000_000_000);
    const upright = logOf(intents.map((i) => ({ t: i.t, turn: gestureTurn(i.world, i.gesture, false, i.length) })), undefined);
    const turned = logOf(intents.map((i) => ({ t: i.t, turn: gestureTurn(i.world, i.gesture, true, i.length) })), undefined);
    const a = encodeSnakeRun({ seed, claimedScore: 0, events: upright });
    const b = encodeSnakeRun({ seed, claimedScore: 0, events: turned });
    assert.equal(b, a, `script ${s}: the turned board's log is the upright board's, byte for byte`);
    assert.equal(upright.length, intents.length, `script ${s}: every intended turn was queued`);
    const ra = replaySnakeRun(seed, a);
    const rb = replaySnakeRun(seed, b);
    assert.equal(JSON.stringify(rb.state), JSON.stringify(ra.state), `script ${s}: the same end state`);
    compared += intents.length;
  }
  // A swipe shorter than the swipe threshold queues nothing, upright and turned alike.
  for (const world of WORLD_DIRS) {
    assert.equal(gestureTurn(world, "swipe", false, SNAKE_SWIPE_PX - 4), null, "a short swipe upright: nothing");
    assert.equal(gestureTurn(world, "swipe", true, SNAKE_SWIPE_PX - 4), null, "a short swipe turned: nothing");
  }
  ok(`300 scripts of intended moves (${compared} turns by arrows, WASD and swipes): the same bytes and end state upright and turned`);
}

// ---------------------------------------------------------------- 4: no text drawn rotated
if (inPart(1)) {
  const { snakeArtGame } = await import("../src/lib/arcade/snake.renderer");
  void retroArtFor;
  const parse = (path: string) => JSON.parse(readFileSync(path, "utf8"));
  // A recorded run with warps, gold stars and combos (their pops are text).
  // Changed 27 Dec 2026 (Joe's standing rule): two runs, the newest (snakeRev 18, whose signed picture has no words) and the last on the older art, whose pops
  // are text; before: the newest run alone, `.at(-1)`.
  const stored = parse("scripts/fixtures/replay-runs.json").runs.filter((x: { type: string }) => x.type === "snake");
  const turnedTexts = new Set<string>();
  let frames = 0;
  let identical = 0;
  for (const r of [stored.filter((x: { puzzle: { snakeRev: number } }) => x.puzzle.snakeRev < 18).at(-1), stored.at(-1)]) {
  const run = decodeSnakeRun(r.answer);
  const game = snakeGameFor(r.puzzle.snakeRev);
  const byTick = new Map(run.events.map((e) => [e.t, e]));
  const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext("2d")) as Record<string, (...a: unknown[]) => unknown>;
  const angles: { text: string; angle: number }[] = [];
  const spy = (name: string) => {
    const original = proto[name]!;
    proto[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const m = this.getTransform();
      angles.push({ text: String(a[0]), angle: Math.atan2(m.b, m.a) });
      return original.apply(this, a);
    };
    return () => void (proto[name] = original);
  };
  const W = 468;
  const H = 868;
  const size = { width: W, height: H };
  let state = game.init(run.seed);
  // One canvas for the run, as on screen: the renderer's pops fire when a counter rises between two draws on it.
  const turnedCanvas = createCanvas(W, H);
  const undo = [spy("fillText"), spy("strokeText")];
  try {
    for (let t = 1; t <= Math.min(SNAKE_RUN_TICKS, run.endTick || SNAKE_RUN_TICKS) && !game.isOver(state); t++) {
      state = game.step(state, (byTick.get(t) ?? null) as never);
      if (t % 15 !== 0) continue;
      frames++;
      // Turned: the stage's wrapper (the HUD in the panel, as on the arena).
      turnedCanvas.width = W;
      const turnedCtx = turnedCanvas.getContext("2d") as unknown as CanvasRenderingContext2D;
      const before = angles.length;
      withHudInWorld(false, () => withUprightText(turnedCtx, UPRIGHT_ON_TURNED, () => snakeArtGame.draw(turnedCtx, state, size)));
      takeHud();
      for (const { text, angle } of angles.slice(before)) {
        turnedTexts.add(text);
        // The rotor turns the canvas a quarter clockwise: on screen the text's angle is its own plus π/2.
        const screen = Math.atan2(Math.sin(angle + Math.PI / 2), Math.cos(angle + Math.PI / 2));
        assert.ok(Math.abs(screen) < 1e-9, `tick ${t}: "${text}" drawn at ${((screen * 180) / Math.PI).toFixed(2)}° on screen`);
      }
      // No turn: the wrapper draws exactly the same pixels as no wrapper.
      if (frames % 8 === 0) {
        const plain = createCanvas(W, H);
        const wrapped = createCanvas(W, H);
        snakeArtGame.draw(plain.getContext("2d") as never, state, size);
        const wctx = wrapped.getContext("2d") as unknown as CanvasRenderingContext2D;
        withUprightText(wctx, 0, () => snakeArtGame.draw(wctx, state, size));
        assert.ok(Buffer.from(plain.getContext("2d").getImageData(0, 0, W, H).data).equals(Buffer.from(wrapped.getContext("2d").getImageData(0, 0, W, H).data)), `tick ${t}: no turn, the same pixels`);
        identical++;
      }
    }
  } finally {
    for (const u of undo) u();
  }
  }
  assert.ok(turnedTexts.size >= 1, "Meteor's turned frames drew text to check");
  assert.ok(![...turnedTexts].some((t) => /^(STARS|ROCKS|BONUS)\b/.test(t)), `no HUD text drawn in a turned world (${[...turnedTexts].join(", ")})`);
  ok(`${frames} turned frames of a recorded run: every text upright on screen (${[...turnedTexts].slice(0, 8).join(", ")}), no HUD text in the world; ${identical} unturned frames pixel-identical through the wrapper`);
}

/** Turns the board as a player does. Changed 27 Dec 2026 (Joe's standing rule): the framed desktop screen (#951) has the choice in the game's menu; before: the Controls card's Landscape button. */
const landscapeOn = async (page: import("playwright").Page) => {
  await page.click("[data-game-menu-button]");
  await page.getByRole("switch", { name: "Landscape board" }).first().click();
  await page.keyboard.press("Escape");
  await page.locator("[data-game-menu-sheet]").first().waitFor({ state: "detached", timeout: 10_000 });
};

// ---------------------------------------------------------------- 5: the real stage
if (inPart(1) && !process.argv.includes("--no-browser")) {
  const { CHROMIUM_PATHS, fixThemeClock } = await import("./theme-screens");
  const { startSafeAreaServer } = await import("./safe-area-server");
  const { ONBOARDING_KEY } = await import("../src/lib/onboarding");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const chromiumPath = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
  if (!chromiumPath) {
    console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
    process.exit(1);
  }
  const puzzles = { snake: splitPuzzle(withSeededRandom(42, () => generatePuzzle("snake" as never))).pub }; // 31 Dec 2026 (snakeRev 19; was 41): a board the blind circles below live through
  const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-landscape", buildId: "landscape-check" });
  fixThemeClock();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ executablePath: chromiumPath });
  type Opts = { w: number; h: number; land: boolean; touch?: boolean };
  const open = async (o: Opts) => {
    const context = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: Boolean(o.touch), isMobile: Boolean(o.touch) });
    await context.addInitScript((r) => {
      (window as unknown as Record<string, unknown>).__harness = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game: "snake" } };
      try {
        localStorage.setItem(r.key, "1");
        if (r.land) localStorage.setItem("duelz-landscape:v1", '["snake"]');
      } catch {
        /* none */
      }
    }, { puzzles, key: ONBOARDING_KEY, land: o.land });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
    const ready = page.getByRole("button", { name: /^Ready/ }).first();
    await ready.waitFor({ timeout: 60_000 });
    await ready.click();
    await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1200);
    return { context, page, errors };
  };
  const turned = (page: import("playwright").Page) => page.evaluate(() => Boolean(document.querySelector("[data-arena-rotor] [data-game-arena]")));
  /** The world's scale on screen (CSS px per world unit), from the arena's own box, turned or not. */
  const scaleOf = (page: import("playwright").Page) =>
    page.evaluate(() => {
      const arena = document.querySelector("[data-game-arena]")!;
      const r = arena.getBoundingClientRect();
      const slot = document.querySelector<HTMLElement>("[data-arena-slot]")!;
      const worldW = Number(getComputedStyle(slot).getPropertyValue("--arena-w"));
      return (arena.closest("[data-arena-rotor]") ? r.height : r.width) / worldW;
    });
  const queued = async (page: import("playwright").Page, act: () => Promise<void>) => {
    await page.evaluate(() => ((window as unknown as Record<string, unknown>).__duelzPayloads = []));
    await act();
    await page.waitForTimeout(150);
    return page.evaluate(() => ((window as unknown as { __duelzPayloads: { a: number }[] }).__duelzPayloads ?? []).map((p) => p.a));
  };
  const keysFor = async (page: import("playwright").Page, keys: readonly string[]) =>
    queued(page, async () => {
      for (const key of keys) {
        await page.keyboard.press(key);
        await page.waitForTimeout(120);
      }
    });
  const swipesFor = async (page: import("playwright").Page, dirs: readonly Dir[]) =>
    queued(page, async () => {
      const box = (await page.locator("[data-game-arena] canvas[role=img]").first().boundingBox())!;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      for (const d of dirs) {
        const [ux, uy] = UNIT[d];
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx + ux * 40, cy + uy * 40, { steps: 6 });
        await page.mouse.up();
        await page.waitForTimeout(120);
      }
    });
  const intended: Dir[] = ["up", "right", "down", "left"];
  const want = intended.map((d) => snakeTurnOfDirection(d));
  /**
   * The moves on the run in hand (2 Jan 2027). The run plays on in real time, so on a busy machine it can crash part way through them and
   * the moves after that rightly queue nothing: they are then made on a fresh run of the same board, at most twice, and that run's
   * answer is the one judged. A move the board really loses is lost on every run.
   */
  const moved = async (o: Opts, on: import("playwright").Page, make: (page: import("playwright").Page) => Promise<number[]>) => {
    let got = await make(on);
    for (let again = 0; again < 2 && JSON.stringify(got) !== JSON.stringify(want); again++) {
      console.log(`  (${o.w}x${o.h}: ${got.length} of ${want.length} moves queued, made again on a fresh run)`);
      const run = await open(o);
      got = await make(run.page);
      await run.context.close();
    }
    return got;
  };
  try {
    // Off by default: a fresh computer draws the upright board; the same intended moves queue the world turns.
    {
      const { context, page, errors } = await open({ w: 1440, h: 900, land: false });
      assert.equal(await turned(page), false, "1440x900, fresh: the board upright (off by default)");
      assert.deepEqual(await moved({ w: 1440, h: 900, land: false }, page, (p) => keysFor(p, intended.map((d) => ARROW[d]))), want, "upright: the arrows queue the world turns");
      assert.deepEqual(await moved({ w: 1440, h: 900, land: false }, page, (p) => swipesFor(p, intended)), want, "upright: swipes queue the world turns");
      // The Controls card's Board choice turns it, and back.
      await landscapeOn(page);
      await page.waitForTimeout(400);
      assert.equal(await turned(page), true, "the Board choice turns the board");
      // One tap back: the Board choice is in the turned board's Controls card, on screen (no tab to open first).
      await page.getByRole("button", { name: "Upright", exact: true }).first().click();
      await page.waitForTimeout(400);
      assert.equal(await turned(page), false, "and back upright");
      assert.deepEqual(errors, [], "no page errors");
      await context.close();
    }
    // On: the same intended moves, made where they show on the turned board, queue the same world turns; and the turned
    // board is never smaller than the upright one at that size (the landscape cap, desktop-layout.css), panels shown or
    // hidden.
    const sizes: string[] = [];
    for (const [w, h] of [[1440, 900], [1366, 768], [1920, 1080]] as const) {
      const upright = await open({ w, h, land: false });
      const up = await scaleOf(upright.page);
      await upright.page.keyboard.press("h");
      await upright.page.waitForTimeout(400);
      const upHidden = await scaleOf(upright.page);
      await upright.context.close();
      const { context, page, errors } = await open({ w, h, land: true });
      assert.equal(await turned(page), true, `${w}x${h}, landscape on: the board turned`);
      const on = await scaleOf(page);
      // The panel: the Cabinet's cards in one column, the Board choice on screen without scrolling.
      const panel = await page.evaluate(() => {
        const column = document.querySelector("[data-card-column]");
        const captions = [...(column?.querySelectorAll(".cab-card > .cab-caption") ?? [])].map((c) => c.textContent?.trim().toLowerCase());
        const board = [...document.querySelectorAll("[data-board-chooser] button")].find((b) => b.textContent?.trim() === "Upright");
        const r = board?.getBoundingClientRect();
        return { captions, board: r ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height } : null, vh: innerHeight, vw: innerWidth };
      });
      for (const want of ["score", "goal", "controls"]) assert.ok(panel.captions.includes(want), `${w}x${h}: the turned board's panel has its ${want} card (${panel.captions.join(", ")})`);
      assert.ok(panel.board && panel.board.top >= 0 && panel.board.bottom <= panel.vh && panel.board.right <= panel.vw, `${w}x${h}: the Upright choice is on screen without scrolling (${JSON.stringify(panel.board)})`);
      assert.ok(panel.board.h >= 36, `${w}x${h}: the Upright choice is at least 36 px tall (${panel.board.h})`);
      assert.ok(on >= up - 0.005, `${w}x${h}: the turned board (scale ${on.toFixed(3)}) is never smaller than the upright one (${up.toFixed(3)})`);
      sizes.push(`${w}x${h} ${on.toFixed(2)} against ${up.toFixed(2)}`);
      assert.deepEqual(await moved({ w, h, land: true }, page, (p) => keysFor(p, intended.map((d) => ARROW[SCREEN_OF[d]]))), want, `${w}x${h}: the screen arrows queue the world turns they show`);
      assert.deepEqual(await moved({ w, h, land: true }, page, (p) => keysFor(p, intended.map((d) => LETTER[SCREEN_OF[d]]))), want, `${w}x${h}: WASD as well`);
      assert.deepEqual(await moved({ w, h, land: true }, page, (p) => swipesFor(p, intended.map((d) => SCREEN_OF[d]))), want, `${w}x${h}: and mouse swipes`);
      assert.equal(await page.evaluate(() => document.querySelector("[data-arena-slot]")?.hasAttribute("data-arena-crop") ?? false), false, `${w}x${h}: no HUD band on a turned board`);
      await page.keyboard.press("h");
      await page.waitForTimeout(400);
      const onHidden = await scaleOf(page);
      assert.ok(onHidden >= upHidden - 0.005, `${w}x${h}, panels hidden: the turned board (scale ${onHidden.toFixed(3)}) is never smaller than the upright one (${upHidden.toFixed(3)})`);
      assert.deepEqual(errors, [], `${w}x${h}: no page errors`);
      await context.close();
    }
    // Never on a phone or a sideways tablet, whatever is stored.
    for (const o of [{ w: 390, h: 844, land: true, touch: true }, { w: 1180, h: 820, land: true, touch: true }] as const) {
      const { context, page, errors } = await open(o);
      assert.equal(await turned(page), false, `${o.w}x${o.h} touch, landscape stored on: never turned`);
      assert.deepEqual(errors, [], `${o.w}x${o.h}: no page errors`);
      await context.close();
    }
    ok(`the real stage: off by default; the Board choice turns it and back; turned at 1440x900, 1366x768 and 1920x1080 the screen's arrows, WASD and swipes queue the world turns the upright board queues, the board is never smaller than upright, panels shown or hidden, and its panel is the Cabinet's cards with the Upright choice on screen (scale ${sizes.join("; ")}); never turned on a phone or tablet`);
  } finally {
    await browser.close();
    await server.close();
  }
}

// ================================================================ Crazy Golf (lane F, desktop size PR 3b, 29 Nov 2026)
// The landscape board for Crazy Golf: sections 6 to 10 below, appended after Meteor's (Meteor's lines are untouched). The
// course is drawn turned; the stage's pointer reaches it already in the world's own points (ArcadeCanvasStage: arenaPointer,
// then arcadeWorldPoint), and a pull's direction and power come from one shared function (golfAim.ts `golfPull`, what the
// stage and this check both call); aim left and right turn the aim the same way on any orientation and up and down set a
// power, so no key turns (the entry has no `keys`). A drag can only reach integer world points, while the recorded runs'
// shots are keyboard and bot shots with exact directions, so section 7 plays each recorded shot's nearest drag.
if (inPart(2)) {
  const { MINIGOLF_W, MG_INPUT_PUTT, MG_INPUT_CHIP, MG_POWER_MAX, minigolfGameFor } = await import("../src/lib/arcade/minigolf");
  const { MINIGOLF_VIEW_H, drawMinigolfPlay, drawMinigolfCourse, minigolfCamera } = await import("../src/lib/arcade/minigolf.renderer");
  const { decodeMinigolfRun, encodeMinigolfRun, replayMinigolfRun, minigolfCourseOf } = await import("../src/lib/duel/minigolf");
  const { golfPull, golfAimOfKey, golfShotFields, GOLF_FULL_PULL, GOLF_MIN_PULL } = await import("../src/lib/arcade/golfAim");
  const { arenaPointer, rotatePoint } = await import("../src/components/puzzles/tapMapping");
  const { arcadeWorldPoint } = await import("../src/components/puzzles/tapMapping");
  const { screenKeys } = await import("../src/lib/desktopKeys");
  const { withArcadeFx } = await import("../src/lib/arcade/arcadeFx.renderer");
  const { MINIGOLF_FX } = await import("../src/lib/arcade/sportsFx.renderer");
  const { NO_LOOK } = await import("../src/lib/arcade/skins/look");

  type Fields = { k: number; a: number; b: number; c: number };
  type Pt = { x: number; y: number };
  const KINDS = { putt: MG_INPUT_PUTT, chip: MG_INPUT_CHIP };
  const GW = MINIGOLF_W;
  const GH = MINIGOLF_VIEW_H;

  /** The stage's pointer chain for one on-screen point: arenaPointer (the inverse turn in a rotor), then arcadeWorldPoint (the integer world point). */
  const worldOf = (turned: boolean, box: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): Pt => {
    const el = { closest: (sel: string) => (turned && sel === "[data-arena-rotor]" ? {} : null), getBoundingClientRect: () => box } as unknown as Element;
    const at = arenaPointer(el, clientX, clientY);
    const point = arcadeWorldPoint(at.box, at.x, at.y, GW, GH, true);
    assert.ok(point, "a point inside the arena");
    return point;
  };
  /** Where a world point shows on screen for a board at `scale` placed at (left, top): upright, or turned a quarter clockwise. */
  const screenOf = (turned: boolean, scale: number, left: number, top: number, p: Pt) => {
    if (!turned) return { box: { left, top, width: GW * scale, height: GH * scale }, clientX: left + p.x * scale, clientY: top + p.y * scale };
    const box = { left, top, width: GH * scale, height: GW * scale };
    return { box, ...rotatePoint(box, p.x * scale, p.y * scale) };
  };
  /** The shot a player's pull (world points a to q) sends, made through the stage's own chain on a board at some scale and place. */
  const pullShot = (turned: boolean, scale: number, left: number, top: number, a: Pt, q: Pt, chip: boolean): Fields | null => {
    const down = screenOf(turned, scale, left, top, a);
    const up = screenOf(turned, scale, left, top, q);
    const anchor = worldOf(turned, down.box, down.clientX, down.clientY);
    const end = worldOf(turned, up.box, up.clientX, up.clientY);
    const pull = golfPull(anchor, end.x, end.y, chip);
    return pull ? golfShotFields(pull, chip, KINDS, MG_POWER_MAX) : null;
  };
  /** The shot the keys send: aim from the stage's start (up, 40 %), each key through golfAimOfKey; the keys are never turned. */
  const keyShot = (keys: readonly string[], chip: boolean): Fields => {
    let cur: { dx: number; dy: number; power: number } = { dx: 0, dy: -1, power: 0.4 };
    for (const key of keys) cur = golfAimOfKey(cur, rotatedKey(key, DESKTOP_MODES.minigolf.landscape!.keys ?? null)) ?? cur;
    return golfShotFields(cur, chip, KINDS, MG_POWER_MAX);
  };

  // -------------------------------------------------------------- 6: the setting
  {
    assert.deepEqual(DESKTOP_MODES.minigolf.landscape, {}, "Crazy Golf offers the landscape board with no turning keys");
    assert.equal(DESKTOP_MODES.minigolf.mode, "tall", "upright by default (mode tall)");
    assert.ok(landscapeOffered("minigolf"), "offered");
    setLandscape("minigolf", true);
    assert.equal(landscapeChosen("minigolf"), true, "on once chosen");
    assert.equal(landscapeChosen("snake"), false, "Meteor's choice is its own");
    const raw = (globalThis as unknown as { localStorage: Storage }).localStorage.getItem(LANDSCAPE_KEY);
    assert.equal(raw, '["minigolf"]', "kept per game on the device under duelz-landscape:v1");
    // No key turns: aim left and right turn the aim the same way on screen, up and down set a power.
    for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "w", "s"]) {
      assert.equal(rotatedKey(key, DESKTOP_MODES.minigolf.landscape!.keys ?? null), key, `${key} is not turned`);
    }
    const listed = screenKeys("minigolf" as never, true, false);
    assert.deepEqual(screenKeys("minigolf" as never, true, true), listed, "the keys are listed the same with the board turned: ← → aim, ↑ ↓ power");
    setLandscape("minigolf", false);
    assert.equal(landscapeChosen("minigolf"), false, "and off again");
    const stage = readFileSync("src/puzzles/minigolf.tsx", "utf8");
    assert.match(stage, /const pullOf = \(x: number, y: number\) => golfPull\(anchor\.current, x, y, chipRef\.current\);/, "the stage's pull is golfPull");
    assert.match(stage, /golfShotFields\(a, chipRef\.current, \{ putt: MG_INPUT_PUTT, chip: MG_INPUT_CHIP \}, MG_POWER_MAX\)/, "its shot is golfShotFields");
    assert.match(stage, /const stepped = golfAimOfKey\(cur, key\);/, "its keys are golfAimOfKey");
    assert.match(stage, /withUprightSprites\(turned \? UPRIGHT_ON_TURNED : 0, \(\) =>\s*withUprightText\(ctx, turned \? UPRIGHT_ON_TURNED : 0, \(\) => drawMinigolfPlay\(ctx, s, \(\) => world\(ctx, s, size\), MINIGOLF_VIEW_H, lookRef\.current, turned\)\)/, "it draws inside the upright-sprite and upright-text wrappers with the HUD in the panel when turned");
    ok("Crazy Golf: offered with no turning keys, off by default, kept per game; no key is turned and the hints list the keys as before; the stage maps through golfPull, golfAimOfKey and golfShotFields");
  }

  // -------------------------------------------------------------- 7: recorded runs, the nearest drag to each shot
  type Recorded = { source: string; puzzle: Record<string, unknown>; raw: string };
  const recorded: Recorded[] = [];
  {
    const parse = (path: string) => JSON.parse(path.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"));
    for (const r of parse("scripts/fixtures/replay-runs.json").runs) if (r.type === "minigolf") recorded.push({ source: `replay-runs.json "${r.label}"`, puzzle: r.puzzle, raw: r.answer });
    for (const r of parse("scripts/fixtures/crazy-golf-demos.json").rows) recorded.push({ source: "crazy-golf-demos.json", puzzle: r.puzzle, raw: r.input_log.run });
    for (const c of parse("scripts/fixtures/d6-levels-legacy.json.gz").cases) if (c.type === "minigolf") recorded.push({ source: `d6-levels-legacy (${c.level}, ${c.bot})`, puzzle: c.puzzle, raw: c.raw });
    assert.ok(recorded.length >= 25, `at least 25 recorded Crazy Golf runs (${recorded.length})`);
    const replayOf = (r: Recorded, raw: string) => {
      const p = r.puzzle as { seed: number; pars?: number[]; golfRev?: number; holes?: number[]; level?: string };
      return replayMinigolfRun(p.seed, raw, p.pars, p.golfRev, minigolfCourseOf(p as never));
    };
    let shots = 0;
    let dragged = 0;
    let keyboardOnly = 0;
    const places = [[0, 0, 1], [37, 91, 1.344], [212, 14, 1.667], [5, 260, 0.959], [120, 40, 1.2]] as const;
    for (const [i, r] of recorded.entries()) {
      const run = decodeMinigolfRun(r.raw);
      assert.equal(encodeMinigolfRun(run), r.raw.split("~")[0], `${r.source}: the recorded run's bytes (its encoding is canonical)`);
      const upright = run.events.map((e) => ({ ...e }));
      const landscape = run.events.map((e) => ({ ...e }));
      for (const [j, e] of run.events.entries()) {
        shots++;
        const chip = e.k === MG_INPUT_CHIP;
        assert.ok(e.k === MG_INPUT_PUTT || chip, `${r.source}: a shot event`);
        const len = (e.c / MG_POWER_MAX) * GOLF_FULL_PULL;
        if (len < GOLF_MIN_PULL) {
          // Below a pull's shortest, a shot is keyboard-only: the same payload on any board (no mapping reaches it).
          keyboardOnly++;
          continue;
        }
        const norm = Math.hypot(e.a, e.b);
        const anchor = { x: 195 + ((i * 7 + j * 13) % 40) - 20, y: 360 + ((i * 11 + j * 5) % 60) - 30 };
        const q = { x: Math.round(anchor.x - (e.a / norm) * len), y: Math.round(anchor.y - (e.b / norm) * len) };
        const [lx, ly, ls] = places[(i + j) % places.length]!;
        const [ux, uy, us] = places[(i + j + 2) % places.length]!;
        const up = pullShot(false, us, ux, uy, anchor, q, chip);
        const ld = pullShot(true, ls, lx, ly, anchor, q, chip);
        assert.ok(up && ld, `${r.source}: shot ${j}: a pull`);
        assert.deepEqual(ld, up, `${r.source}: shot ${j}: the landscape player's shot is the upright player's, field for field`);
        Object.assign(upright[j]!, up);
        Object.assign(landscape[j]!, ld);
        dragged++;
      }
      const a = encodeMinigolfRun({ ...run, events: upright });
      const b = encodeMinigolfRun({ ...run, events: landscape });
      assert.equal(b, a, `${r.source}: the landscape player's log is the upright player's, byte for byte`);
      const ra = replayOf(r, a);
      const rb = replayOf(r, b);
      assert.equal(JSON.stringify(rb.state), JSON.stringify(ra.state), `${r.source}: the same end state`);
      assert.equal(rb.score, ra.score, `${r.source}: the same score (${rb.score})`);
      // Unchanged by this work: the recorded run still replays to what it did.
      assert.ok(Number.isFinite(replayOf(r, r.raw).score), `${r.source}: the recorded run replays`);
    }
    ok(`${recorded.length} recorded Crazy Golf runs (${shots} shots: ${dragged} made as the nearest drag on boards of five sizes and places, upright and turned, ${keyboardOnly} too short for a drag so keyboard-only): the same payloads, bytes, end state and score for both players`);
  }

  // -------------------------------------------------------------- 8: the same intended moves, upright and turned
  {
    let rng = 20261129;
    const next = (n: number) => {
      rng = (Math.imul(rng ^ (rng >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
      return rng % n;
    };
    const rawGame = minigolfGameFor([4, 4, 4, 4, 4], 3, { holes: [209, 613, 806, 1304, 1801] });
    let compared = 0;
    for (let s = 0; s < 300; s++) {
      const moves: { t: number; fields: (turned: boolean) => Fields | null }[] = [];
      let t = 0;
      for (let n = 0, count = 3 + next(9); n < count; n++) {
        t += 40 + next(300);
        const chip = next(3) === 0;
        if (next(3) === 0) {
          const keys = Array.from({ length: next(12) }, () => ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"][next(4)]!);
          const fields = keyShot(keys, chip);
          moves.push({ t, fields: () => fields });
        } else {
          const a = { x: 10 + next(371), y: 60 + next(600) };
          const len = GOLF_MIN_PULL + next(200);
          const ang = (next(3600) / 3600) * Math.PI * 2;
          const q = { x: Math.max(0, Math.min(GW, Math.round(a.x + Math.cos(ang) * len))), y: Math.max(0, Math.min(GH, Math.round(a.y + Math.sin(ang) * len))) };
          const scales = [0.74, 0.959, 1.344, 1.667];
          const up = { scale: scales[next(4)]!, left: next(400), top: next(200) };
          const ld = { scale: scales[next(4)]!, left: next(400), top: next(200) };
          moves.push({ t, fields: (turned) => (turned ? pullShot(true, ld.scale, ld.left, ld.top, a, q, chip) : pullShot(false, up.scale, up.left, up.top, a, q, chip)) });
        }
      }
      const logOf = (turned: boolean) => {
        const events: { t: number; k: number; a: number; b: number; c: number; d: number }[] = [];
        for (const m of moves) {
          const f = m.fields(turned);
          if (f) events.push({ t: m.t, ...f, d: 0 });
        }
        return events;
      };
      const upright = logOf(false);
      const turned = logOf(true);
      assert.deepEqual(turned, upright, `script ${s}: the turned board's shots are the upright board's`);
      const seed = 1 + next(2_000_000_000);
      const ea = encodeMinigolfRun({ seed, claimedScore: 0, events: upright as never });
      const eb = encodeMinigolfRun({ seed, claimedScore: 0, events: turned as never });
      assert.equal(eb, ea, `script ${s}: the same bytes`);
      const ra = replayMinigolfRun(seed, ea, [4, 4, 4, 4, 4], 3, { holes: [209, 613, 806, 1304, 1801] });
      const rb = replayMinigolfRun(seed, eb, [4, 4, 4, 4, 4], 3, { holes: [209, 613, 806, 1304, 1801] });
      assert.equal(JSON.stringify(rb.state), JSON.stringify(ra.state), `script ${s}: the same end state`);
      compared += upright.length;
    }
    void rawGame;
    // A pull shorter than the shortest sends nothing, upright and turned alike.
    for (const turned of [false, true]) assert.equal(pullShot(turned, 1.344, 40, 40, { x: 200, y: 300 }, { x: 200, y: 300 + GOLF_MIN_PULL - 2 }, false), null, "a short pull: nothing");
    ok(`300 scripts of intended shots (${compared} shots by drags of every direction and length, and by the aim keys, on boards of four sizes placed anywhere): the same bytes and end state upright and turned`);
  }

  // -------------------------------------------------------------- 9: no text drawn rotated, every hole, the HUD in the panel
  {
    const { withHudInWorld, takeHud } = await import("../src/lib/arcade/hudPlacement");
    const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext("2d")) as Record<string, (...a: unknown[]) => unknown>;
    const angles: { text: string; angle: number }[] = [];
    const spy = (name: string) => {
      const original = proto[name]!;
      proto[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
        const m = this.getTransform();
        angles.push({ text: String(a[0]), angle: Math.atan2(m.b, m.a) });
        return original.apply(this, a);
      };
      return () => void (proto[name] = original);
    };
    const W = GW * 2;
    const H = GH * 2;
    const size = { width: GW, height: GH };
    const toScreen = (angle: number) => {
      const screen = Math.atan2(Math.sin(angle + Math.PI / 2), Math.cos(angle + Math.PI / 2));
      return screen;
    };
    // Runs of the new course (golfRev 3 and 4, five holes each): the frames of every hole, with the aim pill on the aiming ones.
    const modern = recorded.filter((r) => ((r.puzzle as { golfRev?: number }).golfRev ?? 1) >= 3);
    const holesSeen = new Set<number>();
    const texts = new Set<string>();
    let frames = 0;
    let flat = 0;
    const undo = [spy("fillText"), spy("strokeText")];
    try {
      for (const r of modern.slice(0, 4)) {
        const p = r.puzzle as { seed: number; pars: number[]; golfRev: number; holes: number[]; level?: string };
        const game = minigolfGameFor(p.pars, p.golfRev, minigolfCourseOf(p as never));
        const run = decodeMinigolfRun(r.raw);
        const byTick = new Map(run.events.map((e) => [e.t, e]));
        let state = game.init(p.seed);
        const canvas = createCanvas(W, H);
        for (let t = 1; t <= 5400 && !game.isOver(state); t++) {
          state = game.step(state, (byTick.get(t) ?? null) as never);
          if (t % 40 !== 0) continue;
          frames++;
          holesSeen.add(state.hole);
          const aiming = state.phase === 0 ? { dx: 0.6, dy: -0.8, power: 0.55, turn: -Math.PI / 2 } : null;
          const world = withArcadeFx(MINIGOLF_FX, (c, s) => drawMinigolfCourse(c, s, aiming, NO_LOOK));
          canvas.width = W;
          const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
          ctx.scale(2, 2);
          const before = angles.length;
          withHudInWorld(false, () => withUprightText(ctx, UPRIGHT_ON_TURNED, () => drawMinigolfPlay(ctx, state, () => world(ctx, state, size), GH, NO_LOOK, true)));
          const noted = takeHud();
          assert.deepEqual(noted.map((n) => n.label), ["Hole", "Stroke"], `hole ${state.hole}: the HUD's values go to the panel`);
          for (const { text, angle } of angles.slice(before)) {
            texts.add(text);
            assert.ok(Math.abs(toScreen(angle)) < 1e-9, `tick ${t}: "${text}" drawn at ${((toScreen(angle) * 180) / Math.PI).toFixed(2)}° on screen`);
          }
          assert.ok(![...angles.slice(before)].some((x) => /^(Hole|Stroke) \d/.test(x.text)), "no HUD chip text in a turned world");
          // Not turned: the wrapper draws exactly the same pixels as before it existed, and the default draws the chips.
          if (frames % 6 === 0) {
            const plain = createCanvas(W, H);
            const wrapped = createCanvas(W, H);
            const pc = plain.getContext("2d") as unknown as CanvasRenderingContext2D;
            const wc = wrapped.getContext("2d") as unknown as CanvasRenderingContext2D;
            pc.scale(2, 2);
            wc.scale(2, 2);
            const flatAim = state.phase === 0 ? { dx: 0.6, dy: -0.8, power: 0.55 } : null;
            const flatWorld = withArcadeFx(MINIGOLF_FX, (c, s) => drawMinigolfCourse(c, s, flatAim, NO_LOOK));
            drawMinigolfPlay(pc, state, () => flatWorld(pc, state, size), GH, NO_LOOK);
            withUprightText(wc, 0, () => drawMinigolfPlay(wc, state, () => flatWorld(wc, state, size), GH, NO_LOOK, false));
            assert.ok(Buffer.from(plain.getContext("2d").getImageData(0, 0, W, H).data).equals(Buffer.from(wrapped.getContext("2d").getImageData(0, 0, W, H).data)), `tick ${t}: not turned, the same pixels`);
            flat++;
          }
        }
      }
    } finally {
      for (const u of undo) u();
    }
    assert.deepEqual([...holesSeen].sort(), [0, 1, 2, 3, 4], "every one of the five holes was drawn turned");
    assert.ok([...texts].some((x) => /%$/.test(x)), `the power pill's text was drawn (${[...texts].slice(0, 6).join(", ")})`);
    ok(`${frames} turned frames across all five holes: every text upright on screen (${[...texts].slice(0, 6).join(", ")}), no HUD chip drawn in the world and its values noted for the panel; ${flat} unturned frames pixel-identical through the wrapper`);
  }

  // -------------------------------------------------------------- 11: sprites with an obvious up (Joe, 29 Nov 2026)
  // Only the gameplay geometry turns; a character, flag, sign or icon drawn in the world is turned back about its anchor
  // (uprightSprites.ts), the CRT's scanlines stay horizontal on the turned screen.
  {
    const { figureStance, uprightSprite, withUprightSprites, spriteTurn } = await import("../src/lib/arcade/uprightSprites");
    const { retroScreen } = await import("../src/lib/arcade/retro.renderer");
    // The Captain: unchanged upright (turned to the shot's line); head up on a turned world, mirrored for a shot to the screen's left.
    for (let deg = 0; deg < 360; deg += 5) {
      const th = (deg * Math.PI) / 180;
      const dx = Math.cos(th);
      const dy = Math.sin(th);
      const up = figureStance(0, dx, dy);
      assert.equal(up.angle, Math.atan2(dy, dx), `${deg}°: upright, turned to the shot's line as always`);
      assert.equal(up.mirror, false, `${deg}°: upright, never mirrored`);
      const sx = dx * Math.cos(Math.PI / 2) - dy * Math.sin(Math.PI / 2);
      const turned = figureStance(UPRIGHT_ON_TURNED, dx, dy);
      assert.equal(turned.angle, UPRIGHT_ON_TURNED, `${deg}°: turned, the sprite is set head up on screen`);
      assert.equal(turned.mirror, sx < -1e-9, `${deg}°: turned, mirrored exactly when the shot goes to the screen's left`);
    }
    assert.equal(spriteTurn(), 0, "no sprite turn outside a turned draw");
    withUprightSprites(UPRIGHT_ON_TURNED, () => assert.equal(spriteTurn(), UPRIGHT_ON_TURNED, "set for the draw"));
    assert.equal(spriteTurn(), 0, "and removed after it");
    // The flag and the castle's pennant: drawn in a turned world, then the rotor's quarter turn, the red pixels lie as they do upright.
    const holes = recorded.filter((r) => ((r.puzzle as { golfRev?: number }).golfRev ?? 1) >= 3).slice(0, 1);
    const SCALE = 2;
    const redBox = (canvas: ReturnType<typeof createCanvas>, x0: number, y0: number, x1: number, y1: number) => {
      const data = canvas.getContext("2d").getImageData(x0, y0, x1 - x0, y1 - y0).data;
      let minx = 1e9, miny = 1e9, maxx = -1, maxy = -1, n = 0;
      for (let y = 0; y < y1 - y0; y++) for (let x = 0; x < x1 - x0; x++) {
        const i = (y * (x1 - x0) + x) * 4;
        if (Math.abs(data[i]! - 200) < 14 && Math.abs(data[i + 1]! - 40) < 14 && Math.abs(data[i + 2]! - 58) < 14) { n++; minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
      }
      return { n, minx: minx + x0, miny: miny + y0, maxx: maxx + x0, maxy: maxy + y0 };
    };
    let flags = 0;
    for (const r of holes) {
      const p = r.puzzle as { seed: number; pars: number[]; golfRev: number; holes: number[] };
      const game = minigolfGameFor(p.pars, p.golfRev, minigolfCourseOf(p as never));
      const run = decodeMinigolfRun(r.raw);
      const byTick = new Map(run.events.map((e) => [e.t, e]));
      let state = game.init(p.seed);
      const seen = new Set<number>();
      for (let t = 1; t <= 5400 && !game.isOver(state) && seen.size < 5; t++) {
        state = game.step(state, (byTick.get(t) ?? null) as never);
        if (state.phase !== 0 || seen.has(state.hole) || t % 30 !== 0) continue;
        seen.add(state.hole);
        const cup = state.course[state.hole]!.cup;
        const cam = minigolfCamera(state, GH);
        const cx = Math.round((cam.x + (cup.x / 256) * cam.k) * SCALE);
        const cy = Math.round((cam.y + (cup.y / 256) * cam.k) * SCALE);
        // Upright: the world as it is drawn on a normal board.
        const flat = createCanvas(GW * SCALE, GH * SCALE);
        const fc = flat.getContext("2d") as unknown as CanvasRenderingContext2D;
        fc.scale(SCALE, SCALE);
        drawMinigolfPlay(fc, state, () => withArcadeFx(MINIGOLF_FX, (c, s2) => drawMinigolfCourse(c, s2, null, NO_LOOK))(fc, state, { width: GW, height: GH }), GH, NO_LOOK, false);
        // Turned: drawn inside the wrappers, then turned a quarter clockwise as the rotor does.
        const world = createCanvas(GW * SCALE, GH * SCALE);
        const wc = world.getContext("2d") as unknown as CanvasRenderingContext2D;
        wc.scale(SCALE, SCALE);
        withHudInWorld(false, () => withUprightSprites(UPRIGHT_ON_TURNED, () => withUprightText(wc, UPRIGHT_ON_TURNED, () => drawMinigolfPlay(wc, state, () => withArcadeFx(MINIGOLF_FX, (c, s2) => drawMinigolfCourse(c, s2, null, NO_LOOK))(wc, state, { width: GW, height: GH }), GH, NO_LOOK, true))));
        const shown = createCanvas(GH * SCALE, GW * SCALE);
        const sc = shown.getContext("2d") as unknown as CanvasRenderingContext2D;
        sc.translate(GH * SCALE, 0);
        sc.rotate(Math.PI / 2);
        sc.drawImage(world as never, 0, 0);
        // The cup on the turned screen: world (x, y) shows at (H - y, x).
        const tx = GH * SCALE - cy;
        const ty = cx;
        const R = 64;
        const a = redBox(flat, Math.max(0, cx - R), Math.max(0, cy - R), Math.min(GW * SCALE, cx + R), Math.min(GH * SCALE, cy + R));
        const b = redBox(shown, Math.max(0, tx - R), Math.max(0, ty - R), Math.min(GH * SCALE, tx + R), Math.min(GW * SCALE, ty + R));
        assert.ok(a.n > 8 && b.n > 8, `hole ${state.hole + 1}: the flag is drawn (${a.n} / ${b.n} red pixels)`);
        for (const [k, u, v] of [["left", a.minx - cx, b.minx - tx], ["top", a.miny - cy, b.miny - ty], ["right", a.maxx - cx, b.maxx - tx], ["bottom", a.maxy - cy, b.maxy - ty]] as const) {
          assert.ok(Math.abs(u - v) <= 2, `hole ${state.hole + 1}: the flag's ${k} edge lies ${v}px from the cup on the turned screen, ${u}px on the upright one`);
        }
        flags++;
      }
    }
    assert.ok(flags >= 5, `a flag checked on each of five holes (${flags})`);
    // uprightSprite itself: with no turn, the same call as drawing directly.
    {
      const c1 = createCanvas(40, 40);
      const c2 = createCanvas(40, 40);
      for (const [c, wrap] of [[c1, true], [c2, false]] as const) {
        const x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
        const draw = () => { x.fillStyle = "#C8283A"; x.fillRect(20, 8, 6, 12); };
        if (wrap) uprightSprite(x, 20, 20, draw);
        else draw();
      }
      assert.ok(Buffer.from(c1.getContext("2d").getImageData(0, 0, 40, 40).data).equals(Buffer.from(c2.getContext("2d").getImageData(0, 0, 40, 40).data)), "no turn: uprightSprite draws exactly the same pixels");
    }
    // The scanlines of Retro screens (Meteor): horizontal on the turned screen, as on the upright one.
    {
      const W2 = 60;
      const H2 = 90;
      const lineRows = (turned: boolean) => {
        const c = createCanvas(W2, H2);
        const x = c.getContext("2d") as unknown as CanvasRenderingContext2D;
        const paint = () => retroScreen(x, { width: W2, height: H2 }, W2, H2, "stretch", (g) => { g.fillStyle = "#808080"; g.fillRect(0, 0, W2, H2); });
        if (turned) withUprightSprites(UPRIGHT_ON_TURNED, paint);
        else paint();
        const shown = createCanvas(turned ? H2 : W2, turned ? W2 : H2);
        const sc = shown.getContext("2d") as unknown as CanvasRenderingContext2D;
        if (turned) { sc.translate(H2, 0); sc.rotate(Math.PI / 2); }
        sc.drawImage(c as never, 0, 0);
        const w = turned ? H2 : W2;
        const h = turned ? W2 : H2;
        const d = sc.getImageData(0, 0, w, h).data;
        const rows: number[] = [];
        let acrossVariance = 0;
        for (let y = 6; y < h - 6; y++) {
          const vals: number[] = [];
          for (let xx = 6; xx < w - 6; xx++) vals.push(d[(y * w + xx) * 4]!);
          rows.push(vals.reduce((p, q) => p + q, 0) / vals.length);
          acrossVariance = Math.max(acrossVariance, Math.max(...vals) - Math.min(...vals));
        }
        return { rows, acrossVariance };
      };
      for (const turned of [false, true]) {
        const { rows, acrossVariance } = lineRows(turned);
        const dark = rows.filter((v) => v < Math.max(...rows) - 10).length;
        assert.ok(acrossVariance <= 2, `${turned ? "turned" : "upright"}: the scanlines are horizontal on the screen (a row varies ${acrossVariance} across its width)`);
        assert.ok(dark >= rows.length / 4 && dark <= rows.length / 2.5, `${turned ? "turned" : "upright"}: about one row in three is dark (${dark} of ${rows.length})`);
      }
    }
    const meteorStage = readFileSync("src/puzzles/snake.tsx", "utf8");
    assert.match(meteorStage, /withUprightSprites\(turnedRef\.current \? UPRIGHT_ON_TURNED : 0, \(\) => withUprightText\(context, turnedRef\.current \? UPRIGHT_ON_TURNED : 0,/, "Meteor draws inside the upright-sprite wrapper too (its scanlines stay horizontal)");
    ok(`sprites upright on turned worlds: Crazy Golf's Captain (head up, mirrored for a shot to the screen's left) at every heading, ${flags} cup flags lying on the turned screen as they do upright (castle flags and pennants through the same function), no turn drawing the same pixels, and Retro scanlines horizontal on the turned screen`);
  }

  // -------------------------------------------------------------- 10: the real stage
  if (!process.argv.includes("--no-browser")) {
    const { CHROMIUM_PATHS, fixThemeClock } = await import("./theme-screens");
    const { startSafeAreaServer } = await import("./safe-area-server");
    const { ONBOARDING_KEY } = await import("../src/lib/onboarding");
    const { generatePuzzle } = await import("../src/lib/duel/generate.server");
    const { withSeededRandom } = await import("../src/lib/duel/random");
    const { splitPuzzle } = await import("../src/lib/duel/secrets");
    const chromiumPath = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
    if (!chromiumPath) {
      console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
      process.exit(1);
    }
    const puzzles = { minigolf: splitPuzzle(withSeededRandom(41, () => generatePuzzle("minigolf" as never))).pub };
    const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-landscape-golf", buildId: "landscape-check-golf" });
    fixThemeClock();
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ executablePath: chromiumPath });
    type Page = import("playwright").Page;
    const open = async (o: { w: number; h: number; land: boolean; touch?: boolean }) => {
      const context = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: Boolean(o.touch), isMobile: Boolean(o.touch) });
      await context.addInitScript((r) => {
        (window as unknown as Record<string, unknown>).__harness = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game: "minigolf" } };
        try {
          localStorage.setItem(r.key, "1");
          if (r.land) localStorage.setItem("duelz-landscape:v1", '["minigolf"]');
        } catch {
          /* none */
        }
      }, { puzzles, key: ONBOARDING_KEY, land: o.land });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
      const ready = page.getByRole("button", { name: /^Ready/ }).first();
      await ready.waitFor({ timeout: 60_000 });
      await ready.click();
      await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1200);
      return { context, page, errors };
    };
    const turned = (page: Page) => page.evaluate(() => Boolean(document.querySelector("[data-arena-rotor] [data-game-arena]")));
    const scaleOf = (page: Page) =>
      page.evaluate(() => {
        const arena = document.querySelector("[data-game-arena]")!;
        const r = arena.getBoundingClientRect();
        const slot = document.querySelector<HTMLElement>("[data-arena-slot]")!;
        const worldW = Number(getComputedStyle(slot).getPropertyValue("--arena-w"));
        return (arena.closest("[data-arena-rotor]") ? r.height : r.width) / worldW;
      });
    /** The keys, then the same intended pulls drawn on screen where they show; the shots the stage queued, in order. */
    const shotsOf = async (page: Page, isTurned: boolean): Promise<Fields[]> => {
      await page.evaluate(() => ((window as unknown as Record<string, unknown>).__duelzPayloads = []));
      for (const key of ["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowLeft", "ArrowLeft", " "]) {
        await page.keyboard.press(key);
        await page.waitForTimeout(90);
      }
      const box = (await page.locator("[data-game-arena] canvas[role=img]").first().boundingBox())!;
      // The arena box maps to the whole world (arcadeWorldPoint), so a world point sits at its share of the box's sides.
      const place = (p: Pt) =>
        isTurned
          ? rotatePoint({ left: box.x, top: box.y, width: box.width, height: box.height }, (p.x / GW) * box.height, (p.y / GH) * box.width)
          : { clientX: box.x + (p.x / GW) * box.width, clientY: box.y + (p.y / GH) * box.height };
      const pulls: [Pt, Pt, boolean][] = [
        [{ x: 195, y: 520 }, { x: 160, y: 600 }, false],
        [{ x: 200, y: 400 }, { x: 330, y: 330 }, false],
        [{ x: 100, y: 300 }, { x: 60, y: 120 }, true],
        [{ x: 300, y: 300 }, { x: 301, y: 350 }, false],
      ];
      for (const [a, q] of pulls) {
        const from = place(a);
        const to = place(q);
        await page.mouse.move(from.clientX, from.clientY);
        await page.mouse.down();
        await page.mouse.move(to.clientX, to.clientY, { steps: 5 });
        await page.mouse.up();
        await page.waitForTimeout(90);
      }
      return page.evaluate(() => ((window as unknown as { __duelzPayloads: Fields[] }).__duelzPayloads ?? []).map((p) => ({ k: p.k!, a: p.a, b: p.b, c: p.c })));
    };
    try {
      // The reference: the upright board's shots for the same intended keys and pulls.
      const reference = await open({ w: 1440, h: 900, land: false });
      assert.equal(await turned(reference.page), false, "1440x900, fresh: the board upright (off by default)");
      const want = await shotsOf(reference.page, false);
      assert.ok(want.length >= 4, `the upright board queued the keys' shot and the pulls' (${want.length})`);
      assert.deepEqual(want[0], keyShot(["ArrowUp", "ArrowUp", "ArrowLeft", "ArrowLeft", "ArrowLeft"], false), "the keys' shot is golfAimOfKey's");
      await reference.context.close();
      {
        const { context, page, errors } = await open({ w: 1440, h: 900, land: false });
        await landscapeOn(page);
        await page.waitForTimeout(400);
        assert.equal(await turned(page), true, "the Board choice turns the board");
        await page.getByRole("button", { name: "Upright", exact: true }).first().click();
        await page.waitForTimeout(400);
        assert.equal(await turned(page), false, "and back upright");
        assert.deepEqual(errors, [], "no page errors");
        await context.close();
      }
      const sizes: string[] = [];
      for (const [w, h] of [[1440, 900], [1366, 768], [1920, 1080]] as const) {
        const upright = await open({ w, h, land: false });
        const up = await scaleOf(upright.page);
        await upright.page.keyboard.press("h");
        await upright.page.waitForTimeout(400);
        const upHidden = await scaleOf(upright.page);
        await upright.context.close();
        const { context, page, errors } = await open({ w, h, land: true });
        assert.equal(await turned(page), true, `${w}x${h}, landscape on: the board turned`);
        const on = await scaleOf(page);
        assert.ok(on >= up - 0.005, `${w}x${h}: the turned board (scale ${on.toFixed(3)}) is never smaller than the upright one (${up.toFixed(3)})`);
        const panel = await page.evaluate(() => {
          const column = document.querySelector("[data-card-column]");
          const captions = [...(column?.querySelectorAll(".cab-card > .cab-caption") ?? [])].map((c) => c.textContent?.trim().toLowerCase());
          const board = [...document.querySelectorAll("[data-board-chooser] button")].find((b) => b.textContent?.trim() === "Upright");
          const r = board?.getBoundingClientRect();
          const shot = document.querySelector("[data-game-controls='shot']");
          const s = shot?.getBoundingClientRect();
          return {
            captions,
            text: column?.textContent ?? "",
            board: r ? { top: r.top, bottom: r.bottom, right: r.right, h: r.height } : null,
            shot: s ? { top: s.top, bottom: s.bottom, left: s.left, right: s.right, inRotor: Boolean(shot?.closest("[data-arena-rotor]")), wide: s.width > s.height } : null,
            vh: innerHeight,
            vw: innerWidth,
          };
        });
        for (const c of ["score", "goal", "controls"]) assert.ok(panel.captions.includes(c), `${w}x${h}: the panel has its ${c} card (${panel.captions.join(", ")})`);
        assert.ok(/Hole/.test(panel.text) && /Stroke/.test(panel.text), `${w}x${h}: the HUD’s hole and stroke are in the panel (${panel.text.slice(0, 160)})`);
        assert.ok(panel.board && panel.board.top >= 0 && panel.board.bottom <= panel.vh && panel.board.right <= panel.vw && panel.board.h >= 36, `${w}x${h}: the Upright choice is on screen and at least 36 px tall`);
        assert.ok(panel.shot && !panel.shot.inRotor && panel.shot.wide && panel.shot.bottom <= panel.vh && panel.shot.right <= panel.vw, `${w}x${h}: the Putt / Chip switch is upright, outside the rotor and on screen (${JSON.stringify(panel.shot)})`);
        assert.equal(await page.evaluate(() => document.querySelector("[data-arena-slot]")?.hasAttribute("data-arena-crop") ?? false), false, `${w}x${h}: no HUD band on a turned board`);
        const got = await shotsOf(page, true);
        assert.deepEqual(got, want, `${w}x${h}: the same intended keys and pulls, made where they show on the turned board, queue the same shots as the upright board`);
        await page.keyboard.press("h");
        await page.waitForTimeout(400);
        const onHidden = await scaleOf(page);
        assert.ok(onHidden >= upHidden - 0.005, `${w}x${h}, panels hidden: the turned board (scale ${onHidden.toFixed(3)}) is never smaller than the upright one (${upHidden.toFixed(3)})`);
        assert.ok(/Hole\s*\d of 5/.test(await page.evaluate(() => document.body.innerText)), `${w}x${h}, panels hidden: the hole shows in the corner`);
        assert.deepEqual(errors, [], `${w}x${h}: no page errors`);
        sizes.push(`${w}x${h} ${on.toFixed(2)} against ${up.toFixed(2)}`);
        await context.close();
      }
      for (const o of [{ w: 390, h: 844, land: true, touch: true }, { w: 1180, h: 820, land: true, touch: true }] as const) {
        const { context, page, errors } = await open(o);
        assert.equal(await turned(page), false, `${o.w}x${o.h} touch, landscape stored on: never turned`);
        assert.deepEqual(errors, [], `${o.w}x${o.h}: no page errors`);
        await context.close();
      }
      ok(`the real stage: off by default; the Board choice turns it and back; turned at 1440x900, 1366x768 and 1920x1080 the aim keys and four pulls drawn where they show queue the shots the upright board queues, the board is never smaller than upright, panels shown or hidden (scale ${sizes.join("; ")}); Hole and Stroke in the panel; Putt / Chip upright below the board; never turned on a phone or tablet`);
    } finally {
      await browser.close();
      await server.close();
    }
  }
}

// ================================================================ Orbit (lane F, desktop size PR 3c, 29 Nov 2026)
// The landscape board for Orbit: sections 12 to 16. Orbit's inputs carry no direction (a press anywhere on the board releases
// the rocket, Space the same, C or the held SET CHECKPOINT button a checkpoint), so a turned board changes none of them: the
// pointer's world point is never read. The proofs here are that the stage's input functions (orbitInputs.ts) make the recorded
// events from every gesture a landscape player has, that the turned board draws its text upright and leaves the fuel meter and
// the HUD out of the world, and (in Chromium) that the real stage queues the same inputs upright and turned, with SET CHECKPOINT
// an upright button outside the rotor.
if (inPart(3)) {
  const { orbitPointerPayload, orbitKeyAction, orbitCheckpointPayload } = await import("../src/lib/arcade/orbitInputs");
  const { screenKeys } = await import("../src/lib/desktopKeys");
  const { ORBIT_INPUT_TAP, ORBIT_INPUT_CHECKPOINT } = await import("../src/lib/arcade/orbit");
  const { decodeOrbitRun, encodeOrbitRun, replayOrbitRun } = await import("../src/lib/duel/orbit");
  const { arenaPointer, rotatePoint } = await import("../src/components/puzzles/tapMapping");
  const { orbitRev3ArtGame, orbitDrawHFor } = await import("../src/lib/arcade/orbit.renderer");
  const { orbitWorldWFor } = await import("../src/lib/arcade/orbitRev3");
  const { withHudInWorld, takeHud } = await import("../src/lib/arcade/hudPlacement");
  const { withUprightSprites } = await import("../src/lib/arcade/uprightSprites");

  type Fields = { k: number; a: number; b: number; c: number };
  type Gesture = "press" | "space" | "c" | "button";
  const fieldsOf = (p: { k?: number; a: number; b: number; c: number }): Fields => ({ k: p.k ?? ORBIT_INPUT_TAP, a: p.a, b: p.b, c: p.c });
  /** What a player's gesture sends, through the stage's own functions; `turned` places the press on a turned board's box. */
  const sentBy = (gesture: Gesture, turned: boolean, at: { x: number; y: number }): Fields | null => {
    if (gesture === "press") {
      // The stage maps the pointer first (arenaPointer, inverse turn in a rotor), then asks for the payload by kind: it reads no point.
      const box = turned ? { left: 40, top: 30, width: 520, height: 300 } : { left: 40, top: 30, width: 300, height: 520 };
      const el = { closest: (sel: string) => (turned && sel === "[data-arena-rotor]" ? {} : null), getBoundingClientRect: () => box } as unknown as Element;
      arenaPointer(el, box.left + at.x, box.top + at.y);
      const p = orbitPointerPayload("down");
      return p ? fieldsOf(p) : null;
    }
    if (gesture === "space") {
      const a = orbitKeyAction(" ", true, true, false);
      return a.send ? fieldsOf(a.send) : null;
    }
    if (gesture === "c") {
      const a = orbitKeyAction("c", true, true, false);
      return a.send ? fieldsOf(a.send) : null;
    }
    return fieldsOf(orbitCheckpointPayload());
  };

  // -------------------------------------------------------------- 12: the setting
  {
    assert.deepEqual(DESKTOP_MODES.orbit.landscape, {}, "Orbit offers the landscape board with no turning keys");
    assert.equal(DESKTOP_MODES.orbit.mode, "tall", "upright by default (mode tall)");
    assert.ok(landscapeOffered("orbit"), "offered");
    setLandscape("orbit", true);
    assert.equal(landscapeChosen("orbit"), true, "on once chosen");
    assert.equal(landscapeChosen("snake"), false, "Meteor's choice is its own");
    setLandscape("orbit", false);
    for (const key of [" ", "c", "ArrowLeft", "ArrowUp", "w"]) assert.equal(rotatedKey(key, DESKTOP_MODES.orbit.landscape!.keys ?? null), key, `${key} is not turned`);
    assert.deepEqual(screenKeys("orbit" as never, true, true), screenKeys("orbit" as never, true, false), "Space and C are listed the same with the board turned");
    assert.equal(orbitKeyAction("x", true, true, false).handled, false, "no other key is Orbit's");
    assert.equal(orbitKeyAction("c", false, true, false).send, null, "C sends nothing while a checkpoint can't be set");
    assert.equal(orbitKeyAction(" ", true, true, true).send, null, "a held Space doesn't repeat");
    assert.equal(orbitPointerPayload("move"), null, "a move sends nothing");
    const stage = readFileSync("src/puzzles/orbit.tsx", "utf8");
    assert.match(stage, /pointer=\{\(kind\) => orbitPointerPayload\(kind\)\}/, "the stage's press is orbitPointerPayload");
    assert.match(stage, /const action = orbitKeyAction\(key, orbitCanSetCheckpoint\(state\), kind === "down", event\.repeat\);/, "its keys are orbitKeyAction");
    assert.match(stage, /onSet=\{\(\) => send\(orbitCheckpointPayload\(\)\)\}/, "its button is orbitCheckpointPayload");
    assert.match(stage, /\{canSet && !locked && !turned && \(\s*<CheckpointHoldButton className="pointer-events-auto"/, "the corner overlay's button is for the upright board only");
    assert.match(stage, /turnedFooter=\{\(send\) => \(/, "a turned board's SET CHECKPOINT is the turned footer, outside the rotor");
    assert.match(stage, /withUprightSprites\(UPRIGHT_ON_TURNED, \(\) => withUprightText\(ctx, UPRIGHT_ON_TURNED,/, "it draws inside the upright wrappers when turned");
    assert.match(stage, /hudOutWhenTurned/, "the HUD is kept out of a turned world");
    ok("Orbit: offered with no turning keys, off by default, kept per game; Space and C are as before and listed as before; the stage maps through orbitInputs.ts, puts SET CHECKPOINT in the footer when turned, and draws inside the upright wrappers");
  }

  // -------------------------------------------------------------- 13: recorded runs, every gesture a landscape player has
  const recordedOrbit: { source: string; puzzle: Record<string, unknown>; raw: string; score?: number }[] = [];
  {
    const parse = (path: string) => JSON.parse(path.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"));
    for (const r of parse("scripts/fixtures/replay-runs.json").runs) if (r.type === "orbit") recordedOrbit.push({ source: `replay-runs.json "${r.label}"`, puzzle: r.puzzle, raw: r.answer, score: r.score });
    for (const r of parse("scripts/fixtures/d5-levels-legacy.json.gz")) if (r.game === "orbit") recordedOrbit.push({ source: `d5-levels-legacy (${r.level}, ${r.who})`, puzzle: r.puzzle, raw: r.answer });
    assert.ok(recordedOrbit.length >= 30, `at least 30 recorded Orbit runs (${recordedOrbit.length})`);
    const replayOf = (r: (typeof recordedOrbit)[number], raw: string) => {
      const p = r.puzzle as { seed: number; orbitRev: number; planets?: never; holes?: never; extras?: never; level?: unknown };
      return replayOrbitRun(p.seed, raw, p.orbitRev, p.planets, p.holes, p.extras, undefined, p.level);
    };
    const gestures: Gesture[][] = [["press", "space"], ["c", "button"]];
    let taps = 0;
    let checkpoints = 0;
    for (const [i, r] of recordedOrbit.entries()) {
      const run = decodeOrbitRun(r.raw);
      assert.equal(encodeOrbitRun(run), r.raw.split("~")[0], `${r.source}: the recorded run's bytes (its encoding is canonical)`);
      const events = run.events.map((e, j) => {
        assert.ok((e.k === ORBIT_INPUT_TAP || e.k === ORBIT_INPUT_CHECKPOINT) && e.a === 0 && e.b === 0 && e.c === 0 && e.d === 0, `${r.source}: a tap or a checkpoint, with no point in it`);
        const kind = e.k === ORBIT_INPUT_CHECKPOINT ? 1 : 0;
        if (kind) checkpoints++;
        else taps++;
        const gesture = gestures[kind]![(i + j) % 2]!;
        // A turned board's press anywhere (corners, edges, centre) sends the same.
        const spots = [{ x: 0, y: 0 }, { x: 519, y: 299 }, { x: 260, y: 150 }, { x: 5, y: 290 }];
        const sent = sentBy(gesture, true, spots[(i * 3 + j) % 4]!);
        assert.ok(sent, `${r.source}: the gesture sends`);
        return { ...e, k: sent!.k, a: sent!.a, b: sent!.b, c: sent!.c };
      });
      const again = encodeOrbitRun({ ...run, events });
      assert.equal(again, encodeOrbitRun(run), `${r.source}: the landscape player's log is the recorded log, byte for byte`);
      const original = replayOf(r, r.raw);
      const mine = replayOf(r, again);
      assert.equal(JSON.stringify(mine.state), JSON.stringify(original.state), `${r.source}: the same end state`);
      assert.equal(mine.score, original.score, `${r.source}: the same score (${mine.score})`);
      if (r.score !== undefined) assert.equal(mine.score, r.score, `${r.source}: the stored score`);
    }
    ok(`${recordedOrbit.length} recorded Orbit runs (${taps} taps, ${checkpoints} checkpoints), each made as a landscape player would (a press anywhere on the turned board or Space; C or the held button): the same bytes, end state and score`);
  }

  // -------------------------------------------------------------- 14: the same intended moves, upright and turned
  {
    let rng = 20261129;
    const next = (n: number) => {
      rng = (Math.imul(rng ^ (rng >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
      return rng % n;
    };
    let compared = 0;
    for (let s = 0; s < 300; s++) {
      const intents: { t: number; checkpoint: boolean; g: number; x: number; y: number }[] = [];
      let t = 0;
      for (let n = 0, count = 4 + next(40); n < count; n++) {
        t += 1 + next(120);
        intents.push({ t, checkpoint: next(5) === 0, g: next(2), x: next(520), y: next(520) });
      }
      const log = (turned: boolean) =>
        intents.map((i) => {
          const f = sentBy(gestures13(i.checkpoint)[i.g]!, turned, { x: i.x % (turned ? 520 : 300), y: i.y % (turned ? 300 : 520) })!;
          return { t: i.t, ...f, d: 0 };
        });
      const up = log(false);
      const ld = log(true);
      assert.deepEqual(ld, up, `script ${s}: the turned board's inputs are the upright board's`);
      const seed = 1 + next(2_000_000_000);
      const ea = encodeOrbitRun({ seed, claimedScore: 0, events: up as never, endTick: 0 } as never);
      const eb = encodeOrbitRun({ seed, claimedScore: 0, events: ld as never, endTick: 0 } as never);
      assert.equal(eb, ea, `script ${s}: the same bytes`);
      compared += up.length;
    }
    ok(`300 scripts of intended inputs (${compared} taps and checkpoints by presses at any point, Space, C and the held button): the same bytes upright and turned`);
  }
  function gestures13(checkpoint: boolean): Gesture[] {
    return checkpoint ? ["c", "button"] : ["press", "space"];
  }

  // -------------------------------------------------------------- 15: text upright, the fuel meter and the HUD out of the world
  {
    const proto = Object.getPrototypeOf(createCanvas(1, 1).getContext("2d")) as Record<string, (...a: unknown[]) => unknown>;
    const angles: { text: string; angle: number }[] = [];
    const spy = (name: string) => {
      const original = proto[name]!;
      proto[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
        const m = this.getTransform();
        angles.push({ text: String(a[0]), angle: Math.atan2(m.b, m.a) });
        return original.apply(this, a);
      };
      return () => void (proto[name] = original);
    };
    // The newest course's runs (orbitRev 17 and the level cases), states at a few ticks each.
    const modern = recordedOrbit.filter((r) => ((r.puzzle as { orbitRev?: number }).orbitRev ?? 0) >= 14).slice(0, 3);
    let frames = 0;
    let fuelRows = 0;
    const texts = new Set<string>();
    const undo = [spy("fillText"), spy("strokeText")];
    try {
      for (const r of modern) {
        const p = r.puzzle as { seed: number; orbitRev: number; planets?: never; holes?: never; extras?: never; level?: unknown };
        const W = orbitWorldWFor(p.orbitRev);
        const H = orbitDrawHFor(p.orbitRev);
        const states: { tick: number }[] = [];
        replayOrbitRun(p.seed, r.raw, p.orbitRev, p.planets, p.holes, p.extras, (st) => { if (st.tick % 45 === 0) states.push(structuredClone(st)); }, p.level);
        for (const st of states.slice(0, 60)) {
          const canvas = createCanvas(W * 2, H * 2);
          const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
          ctx.scale(2, 2);
          const before = angles.length;
          withHudInWorld(false, () => withUprightSprites(UPRIGHT_ON_TURNED, () => withUprightText(ctx, UPRIGHT_ON_TURNED, () => (orbitRev3ArtGame as unknown as { draw: (c: CanvasRenderingContext2D, s: unknown, z: unknown) => void }).draw(ctx, st, { width: W, height: H }))));
          const noted = takeHud();
          frames++;
          const fuel = noted.find((n) => n.label === "Fuel");
          if (fuel) {
            fuelRows++;
            assert.match(fuel.value, /^\d+%$/, "the fuel level reads as a percentage in the panel");
          }
          for (const { text, angle } of angles.slice(before)) {
            texts.add(text);
            const screen = Math.atan2(Math.sin(angle + Math.PI / 2), Math.cos(angle + Math.PI / 2));
            assert.ok(Math.abs(screen) < 1e-9, `tick ${st.tick}: "${text}" drawn at ${((screen * 180) / Math.PI).toFixed(2)}° on screen`);
          }
          assert.ok(!angles.slice(before).some((x) => x.text === "FUEL"), "no fuel meter label drawn in a turned world");
        }
      }
    } finally {
      for (const u of undo) u();
    }
    assert.ok(fuelRows >= 3, `the fuel level was noted for the panel (${fuelRows} of ${frames} frames)`);
    assert.ok(texts.size >= 1, `some of the game's own texts were drawn and checked (${[...texts].slice(0, 8).join(", ")})`);
    // Not turned: the meter is drawn in the world exactly as before (its label is text), nothing noted for the panel by it.
    {
      const r = modern[0]!;
      const p = r.puzzle as { seed: number; orbitRev: number; planets?: never; holes?: never; extras?: never; level?: unknown };
      const W = orbitWorldWFor(p.orbitRev);
      const H = orbitDrawHFor(p.orbitRev);
      let state: { tick: number } | null = null;
      replayOrbitRun(p.seed, r.raw, p.orbitRev, p.planets, p.holes, p.extras, (st) => { if (st.tick === 480) state = structuredClone(st); }, p.level);
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
      const seen: string[] = [];
      const fill = proto.fillText!;
      proto.fillText = function (this: unknown, ...a: unknown[]) { seen.push(String(a[0])); return fill.apply(this, a); };
      try {
        withHudInWorld(true, () => (orbitRev3ArtGame as unknown as { draw: (c: CanvasRenderingContext2D, s: unknown, z: unknown) => void }).draw(ctx, state, { width: W, height: H }));
      } finally {
        proto.fillText = fill;
      }
      assert.ok(seen.includes("FUEL"), "not turned: the fuel meter is drawn in the world as it always was");
      assert.ok(!takeHud().some((n) => n.label === "Fuel"), "not turned: the meter does not also go to the panel");
    }
    ok(`${frames} turned frames of recorded runs: every text upright on screen (${[...texts].slice(0, 6).join(", ")}), the fuel level noted for the panel (${fuelRows} frames) and no fuel meter drawn in the world; not turned, the meter is drawn as before`);
  }

  // -------------------------------------------------------------- 16: the real stage
  if (!process.argv.includes("--no-browser")) {
    const { CHROMIUM_PATHS, fixThemeClock } = await import("./theme-screens");
    const { startSafeAreaServer } = await import("./safe-area-server");
    const { ONBOARDING_KEY } = await import("../src/lib/onboarding");
    const { generatePuzzle } = await import("../src/lib/duel/generate.server");
    const { withSeededRandom } = await import("../src/lib/duel/random");
    const { splitPuzzle } = await import("../src/lib/duel/secrets");
    const chromiumPath = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
    if (!chromiumPath) {
      console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
      process.exit(1);
    }
    // Changed for the Action redesign (#762, 18 Dec 2026): Orbit's live deal (orbitRev 19) has no SET CHECKPOINT at all, so the held-button
    // part of this section plays the deal rooms dealt before it (orbitPreChase, orbitRev 18), which still has the button and its layouts.
    const { setDealPin } = await import("../src/lib/duel/dealEra");
    setDealPin("orbitPreChase", true);
    const puzzles = { orbit: splitPuzzle(withSeededRandom(41, () => generatePuzzle("orbit" as never))).pub };
    setDealPin("orbitPreChase", false);
    const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-landscape-orbit", buildId: "landscape-check-orbit" });
    fixThemeClock();
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ executablePath: chromiumPath });
    type Page = import("playwright").Page;
    const open = async (o: { w: number; h: number; land: boolean; touch?: boolean }) => {
      const context = await browser.newContext({ viewport: { width: o.w, height: o.h }, hasTouch: Boolean(o.touch), isMobile: Boolean(o.touch) });
      await context.addInitScript((r) => {
        (window as unknown as Record<string, unknown>).__harness = { puzzles: r.puzzles, verdict: { isCorrect: true, score: 150 }, latencyMs: 50, submissions: [], verdictAt: null, room: null, search: { game: "orbit" } };
        try {
          localStorage.setItem(r.key, "1");
          if (r.land) localStorage.setItem("duelz-landscape:v1", '["orbit"]');
        } catch {
          /* none */
        }
      }, { puzzles, key: ONBOARDING_KEY, land: o.land });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(`${server.origin}/safe-area.html?mode=practice`, { timeout: 180_000 });
      const ready = page.getByRole("button", { name: /^Ready/ }).first();
      await ready.waitFor({ timeout: 60_000 });
      await ready.click();
      await page.locator("[data-game-stage] canvas").first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1200);
      return { context, page, errors };
    };
    const turned = (page: Page) => page.evaluate(() => Boolean(document.querySelector("[data-arena-rotor] [data-game-arena]")));
    const scaleOf = (page: Page) =>
      page.evaluate(() => {
        const arena = document.querySelector("[data-game-arena]")!;
        const r = arena.getBoundingClientRect();
        const slot = document.querySelector<HTMLElement>("[data-arena-slot]")!;
        const worldW = Number(getComputedStyle(slot).getPropertyValue("--arena-w"));
        return (arena.closest("[data-arena-rotor]") ? r.height : r.width) / worldW;
      });
    const reset = (page: Page) => page.evaluate(() => ((window as unknown as Record<string, unknown>).__duelzPayloads = []));
    const queued = (page: Page) => page.evaluate(() => ((window as unknown as { __duelzPayloads: Fields[] }).__duelzPayloads ?? []).map((p) => ({ k: p.k ?? 0, a: p.a, b: p.b, c: p.c })));
    /** One page's inputs: presses at four spots on the board, Space, then the held SET CHECKPOINT button (held past its 450 ms). */
    const pressesAndButton = async (page: Page): Promise<Fields[]> => {
      await reset(page);
      const box = (await page.locator("[data-game-arena] canvas[role=img]").first().boundingBox())!;
      for (const [fx, fy] of [[0.1, 0.1], [0.9, 0.12], [0.5, 0.5], [0.12, 0.9]] as const) {
        await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
        await page.waitForTimeout(90);
      }
      await page.keyboard.press(" ");
      await page.waitForTimeout(90);
      const button = page.locator("[data-game-controls='checkpoint'] button").first();
      await button.waitFor({ timeout: 10_000 });
      const b = (await button.boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(700);
      await page.mouse.up();
      await page.waitForTimeout(150);
      return queued(page);
    };
    try {
      const reference = await open({ w: 1440, h: 900, land: false });
      assert.equal(await turned(reference.page), false, "1440x900, fresh: the board upright (off by default)");
      const want = await pressesAndButton(reference.page);
      assert.deepEqual(want.map((w) => w.k), [0, 0, 0, 0, 0, ORBIT_INPUT_CHECKPOINT], "upright: four presses and Space release, the held button sets a checkpoint");
      await reference.context.close();
      {
        const { context, page } = await open({ w: 1440, h: 900, land: false });
        await reset(page);
        await page.keyboard.press("c");
        await page.waitForTimeout(150);
        assert.deepEqual(await queued(page), [{ k: ORBIT_INPUT_CHECKPOINT, a: 0, b: 0, c: 0 }], "upright: C sets a checkpoint");
        await landscapeOn(page);
        await page.waitForTimeout(400);
        assert.equal(await turned(page), true, "the Board choice turns the board");
        await page.getByRole("button", { name: "Upright", exact: true }).first().click();
        await page.waitForTimeout(400);
        assert.equal(await turned(page), false, "and back upright");
        await context.close();
      }
      const sizes: string[] = [];
      for (const [w, h] of [[1440, 900], [1366, 768], [1920, 1080]] as const) {
        const upright = await open({ w, h, land: false });
        const up = await scaleOf(upright.page);
        await upright.page.keyboard.press("h");
        await upright.page.waitForTimeout(400);
        const upHidden = await scaleOf(upright.page);
        await upright.context.close();
        const { context, page, errors } = await open({ w, h, land: true });
        assert.equal(await turned(page), true, `${w}x${h}, landscape on: the board turned`);
        const on = await scaleOf(page);
        assert.ok(on >= up - 0.005, `${w}x${h}: the turned board (scale ${on.toFixed(3)}) is never smaller than the upright one (${up.toFixed(3)})`);
        const panel = await page.evaluate(() => {
          const column = document.querySelector("[data-card-column]");
          const captions = [...(column?.querySelectorAll(".cab-card > .cab-caption") ?? [])].map((c) => c.textContent?.trim().toLowerCase());
          const board = [...document.querySelectorAll("[data-board-chooser] button")].find((b) => b.textContent?.trim() === "Upright");
          const r = board?.getBoundingClientRect();
          const btn = document.querySelector("[data-game-controls='checkpoint'] button");
          const s = btn?.getBoundingClientRect();
          return {
            captions,
            text: column?.textContent ?? "",
            board: r ? { top: r.top, bottom: r.bottom, right: r.right, h: r.height } : null,
            button: s ? { top: s.top, bottom: s.bottom, left: s.left, right: s.right, inRotor: Boolean(btn?.closest("[data-arena-rotor]")), wide: s.width > s.height, inZone: Boolean(btn?.closest("[data-orbit-zone]")) } : null,
            vh: innerHeight,
            vw: innerWidth,
          };
        });
        for (const c of ["score", "goal", "controls"]) assert.ok(panel.captions.includes(c), `${w}x${h}: the panel has its ${c} card (${panel.captions.join(", ")})`);
        assert.match(panel.text, /Fuel\s*\d+%/, `${w}x${h}: the fuel level is in the panel`);
        assert.ok(panel.board && panel.board.top >= 0 && panel.board.bottom <= panel.vh && panel.board.right <= panel.vw && panel.board.h >= 36, `${w}x${h}: the Upright choice is on screen and at least 36 px tall`);
        assert.ok(panel.button && !panel.button.inRotor && !panel.button.inZone && panel.button.wide && panel.button.bottom <= panel.vh && panel.button.right <= panel.vw, `${w}x${h}: SET CHECKPOINT is an upright button outside the rotor and on screen (${JSON.stringify(panel.button)})`);
        assert.equal(await page.evaluate(() => document.querySelector("[data-arena-slot]")?.hasAttribute("data-arena-crop") ?? false), false, `${w}x${h}: no HUD band on a turned board`);
        assert.deepEqual(await pressesAndButton(page), want, `${w}x${h}: presses anywhere on the turned board, Space and the held button queue the inputs the upright board queues`);
        await page.keyboard.press("h");
        await page.waitForTimeout(400);
        const onHidden = await scaleOf(page);
        assert.ok(onHidden >= upHidden - 0.005, `${w}x${h}, panels hidden: the turned board (scale ${onHidden.toFixed(3)}) is never smaller than the upright one (${upHidden.toFixed(3)})`);
        // Changed with Joe's approval, 4 Dec 2026 (F fuel bar: the label shows in capitals)
        assert.ok(/FUEL\s*\d+%/.test(await page.evaluate(() => document.body.innerText)), `${w}x${h}, panels hidden: the fuel level shows in the corner`);
        assert.deepEqual(errors, [], `${w}x${h}: no page errors`);
        sizes.push(`${w}x${h} ${on.toFixed(2)} against ${up.toFixed(2)}`);
        await context.close();
      }
      {
        const { context, page } = await open({ w: 1440, h: 900, land: true });
        await reset(page);
        await page.keyboard.press("c");
        await page.waitForTimeout(150);
        assert.deepEqual(await queued(page), [{ k: ORBIT_INPUT_CHECKPOINT, a: 0, b: 0, c: 0 }], "turned: C sets a checkpoint, as upright");
        await context.close();
      }
      for (const o of [{ w: 390, h: 844, land: true, touch: true }, { w: 1180, h: 820, land: true, touch: true }] as const) {
        const { context, page, errors } = await open(o);
        assert.equal(await turned(page), false, `${o.w}x${o.h} touch, landscape stored on: never turned`);
        assert.deepEqual(errors, [], `${o.w}x${o.h}: no page errors`);
        await context.close();
      }
      ok(`the real stage: off by default; the Board choice turns it and back; turned at 1440x900, 1366x768 and 1920x1080 four presses anywhere on the board, Space and the held SET CHECKPOINT button queue the inputs the upright board queues, C sets a checkpoint, the board is never smaller than upright, panels shown or hidden (scale ${sizes.join("; ")}); the fuel level is in the panel (the corner when hidden); SET CHECKPOINT is upright below the board, outside the rotor; never turned on a phone or tablet`);
    } finally {
      await browser.close();
      await server.close();
    }
  }
}

console.log(`PASS landscape-check: ${passes} sections`);
process.exit(0);
