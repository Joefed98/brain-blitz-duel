/**
 * The staged intro demos' recorder (24 Dec 2026; the plan: docs/build-dec-2026/intro-guide/, the format:
 * src/lib/demo/staged.ts). A game's script (scripts/staged-demos/games/<id>.ts) plays its fixed intro example on the live
 * practice screen of a running dev server, at 390 × 844, with real touches, and marks the parts that become clips:
 *
 *   export default (async (d) => {
 *     await d.clip("Drag to move", async () => { await d.drag([[120, 700], [260, 700]], 600); });
 *   }) satisfies Play;
 *
 * An arcade game is stepped a sim tick at a time on a stopped clock, so its script can read the sim's state (`d.state()`)
 * before every tick and the recording is the same however slow the machine is. A puzzle runs on the real clock: its board
 * is React and CSS. What is played between clips is part of the run and never shown.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import type { CDPSession, Locator, Page } from "playwright";

import { FN_NAMES } from "./call";
import { puzzleDef, usesArcadeClock } from "../../src/lib/duel/catalogue";
import { dealtSignature, stampSignature } from "../../src/lib/duel/dealSignature";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { StagedClip, StagedDemoLog, StagedLight, StagedTouch } from "../../src/lib/demo/staged";
import { decode, exampleBody } from "../number-demos-record";
import { exampleFor } from "../shots/examples";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { INTRO_EXAMPLE_SEED } from "../../src/lib/duel/puzzleDemo";
import { withSeededRandom } from "../../src/lib/duel/random";
import { UNBLOCK_BANK } from "../../src/lib/duel/unblockBank.server";

export const FIXTURE_DIR = "scripts/fixtures/staged-demos";
export const fixturePath = (game: string): string => `${FIXTURE_DIR}/${game}.json`;
export const VIEW = { width: 390, height: 844 };

export interface StagedFixture {
  game: string;
  /** The stamps it was recorded on, and a digest of the example (the save refuses another). */
  stamps: string;
  digest: string;
  puzzle: PuzzleData;
  log: StagedDemoLog;
}

/** Where the recorder leaves the play region's boxes at the first clip's start, and the watcher compares the demo's own with. */
export const BOXES_DIR = `${tmpdir()}/staged-boxes`;
/** Every box in the play region, relative to it: [tag and name, x, y, w, h]. */
export const PLAY_BOXES = `(() => {
  const region = [...document.querySelectorAll("[data-game-region]")].pop();
  const o = region.getBoundingClientRect();
  return [...region.querySelectorAll("*")].filter((el) => !el.closest("svg svg, [data-fx-layer]") && !["path", "g", "stop", "defs", "circle", "rect", "line", "use", "text"].includes(el.tagName)).slice(0, 600).map((el) => {
    const r = el.getBoundingClientRect();
    return [el.tagName.toLowerCase() + "." + [...el.attributes].filter((a) => /^(data-(?!tsd)|aria-label)/.test(a.name)).map((a) => a.name + "=" + a.value.slice(0, 24)).slice(0, 3).join(" "), r.left - o.left, r.top - o.top, r.width, r.height].map((v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v));
  });
})()`;

/** Keys in one order: the database gives a stored puzzle's back in its own. */
const inOrder = (_k: string, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
export const digestOf = (puzzle: unknown): string => createHash("sha256").update(JSON.stringify(puzzle, inOrder)).digest("hex").slice(0, 16);

/** The intro example as the dev server deals it (Gridlock's is the bank table's first row, as pattern-demos-serve loads it). */
export function stagedExample(game: PuzzleType): PuzzleData {
  // Nucleus: the server deals the generator's own (practiceGenerateFn), the shots' example is an older one.
  if (game === "wordsmith") return withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle("wordsmith", { unblockRow: null } as never)) as PuzzleData;
  if (game !== "unblock") return exampleFor(game);
  const [layout, min, solution] = UNBLOCK_BANK[0]!.split("|");
  return withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle("unblock", { unblockRow: { layout: layout!, min_moves: Number(min), solution: solution! } as never })) as PuzzleData;
}

/** The puzzles whose board moves, deals or runs out by itself. */
const TIMED: ReadonlySet<string> = new Set(["numhunt", "sprint", "truecolours", "snap", "blowfirst", "chain", "cups", "blockparty", "wordthief", "bomb", "balltrack", "pairmatch", "commonground", "gravity"]);

/** A point on the page, px. */
export type Pt = [number, number];
export type Target = string | Locator | Pt;
export type Play = (d: Driver) => Promise<void>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = any;

/** The smallest step of a followed run, in ticks. */
const CREEP = 0.25;
const TICK_MS = 1000 / 60;

/** Nothing a recording or a watched demo opens leaves this machine: no live project, no analytics. */
export async function onlyLocal(page: Page): Promise<void> {
  await page.route((url) => /^https?:$/.test(url.protocol) && url.hostname !== "127.0.0.1" && url.hostname !== "localhost", (route) => route.abort());
}

let builtNames: Record<string, string> | null = null;
/** A server function's name from its URL, on the dev server or on the built one (staged-demos-serve.ts). */
export function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  if (/^[0-9a-f]{64}$/.test(id)) return (builtNames ??= JSON.parse(readFileSync(FN_NAMES, "utf8")) as Record<string, string>)[id] ?? id;
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

/** In the page: finds the live stage's own state and keys through React's tree, and listens to the real touches. */
const PAGE_SIDE = `(async ({ engine }) => {
  const region = document.querySelector("[data-game-region]");
  const fiberOf = (el) => { const k = Object.keys(el).find((x) => x.startsWith("__reactFiber$")); return k ? el[k] : null; };
  const sd = { region, touches: [], all: [], on: false, zero: 0, log: null, taps: null, ticks: 0 };
  window.__sd = sd;
  const up = (from, test) => { for (let f = from; f; f = f.return) { const hit = test(f); if (hit) return hit; } return null; };
  const refsOf = (f) => { const out = []; for (let h = f.memoizedState; h; h = h.next) if (h.memoizedState && typeof h.memoizedState === "object" && "current" in h.memoizedState) out.push(h.memoizedState); return out; };
  sd.props = () => {
    const walk = [...region.querySelectorAll("*")].slice(0, 400);
    for (const el of walk) { const f = fiberOf(el); const hit = f && up(f, (x) => (x.memoizedProps && x.memoizedProps.stateKey && x.memoizedProps.puzzle && x.memoizedProps.phaseStartedAt ? x.memoizedProps : null)); if (hit) return hit; }
    return null;
  };
  let ref = null;
  sd.state = () => {
    if (ref && ref.current && typeof ref.current.tick === "number" && region.isConnected) return ref.current;
    for (const el of region.querySelectorAll("canvas, [data-game-arena], [data-play-area]")) {
      const f = fiberOf(el);
      const hit = f && up(f, (x) => (typeof x.type === "function" || (x.type && x.type.render) ? refsOf(x).find((r) => r.current && typeof r.current === "object" && !(r.current instanceof Node) && typeof r.current.tick === "number") : null));
      if (hit) { ref = hit; return ref.current; }
    }
    return null;
  };
  if (engine) {
    const mod = window.__stagedModules["/src/lib/arcade/engine.ts"];
    sd.encode = mod.encodeInputEvents;
    mod.holdInputsTo({ event: (e, log) => { sd.log = log; return true; }, tap: (t, log) => { sd.taps = log; return true; } });
  }
  // An arcade round's time is its sim's; once the round is over the sim stands still and the wall's runs on (StagedDemo.tsx,
  // demoFeed.ts DEMO_STILL_MS).
  const still = { tick: -1, since: 0 };
  const simNow = () => {
    const tick = sd.state()?.tick ?? Math.max(0, still.tick);
    if (tick !== still.tick) Object.assign(still, { tick, since: performance.now() });
    const past = performance.now() - still.since;
    return tick * (1000 / 60) + (past > 400 ? past : 0);
  };
  if (engine) setInterval(simNow, 50);
  sd.now = () => (engine ? simNow() : (sd.clock ?? performance.now()));
  // A game held with both thumbs (Driver.thumbs): each side's own list, whichever the browser calls the first finger.
  sd.second = null;
  const notes = (kind, e) => {
    if (!sd.on || !e.isTrusted) return;
    const r = region.getBoundingClientRect();
    const f = (v) => Math.round(v * 100000) / 100000;
    const x = f((e.clientX - r.left) / r.width);
    (x > 0.5 ? sd.second : sd.touches).push([kind, Math.max(0, Math.round((sd.now() - sd.zero) * 10) / 10), x, f((e.clientY - r.top) / r.height)]);
  };
  const note = (kind) => (e) => {
    if (sd.second) return void (kind !== 1 && notes(kind, e));
    if (!e.isTrusted || !e.isPrimary) return;
    const r = region.getBoundingClientRect();
    const f = (v) => Math.round(v * 100000) / 100000;
    if (!engine) sd.all.push([kind, f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)]);
    if (!sd.on) return;
    const t = Math.max(0, Math.round((sd.now() - sd.zero) * 10) / 10);
    const last = sd.touches[sd.touches.length - 1];
    if (kind === 1 && last && last[0] === 1 && last[1] === t) sd.touches.pop();
    sd.touches.push([kind, t, f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)]);
  };
  addEventListener("pointerdown", note(0), true);
  addEventListener("pointermove", (e) => { if (e.buttons || e.pressure) note(1)(e); }, true);
  addEventListener("pointerup", note(2), true);
  addEventListener("pointercancel", note(2), true);
})`;

export class Driver {
  private clips: StagedClip[] = [];
  private runs: string[] = [];
  private lights: StagedLight[] = [];
  private clipZero = 0;
  private words: unknown[] = [];
  private moves: unknown[] = [];
  private places: number[] = [];
  private crops: { x: number; y: number; w: number; h: number }[] = [];
  private fullCrop = false;
  private epoch = 0;
  private frame: StagedDemoLog["frame"];
  private shell!: StagedDemoLog["shell"];
  private size = { w: 0, h: 0 };
  private finger: Pt | null = null;
  private down = false;
  /** Nothing has happened since the last clip ended: the next one goes straight on. */
  private idle = false;
  private inClip = false;
  private lastEnd = 0;
  /** The whole example, its answers included. */
  readonly puzzle: Loose;
  readonly pub: PuzzleData;
  readonly engine: boolean;

  constructor(
    readonly page: Page,
    private readonly cdp: CDPSession,
    private readonly origin: string,
    readonly game: PuzzleType,
    private readonly verbose: boolean,
  ) {
    this.puzzle = stagedExample(game);
    this.pub = splitPuzzle(this.puzzle as PuzzleData).pub as PuzzleData;
    this.engine = usesArcadeClock(game);
  }

  log(...args: unknown[]): void {
    if (this.verbose) console.log("   ", ...args);
  }

  /* ------------------------------------------------------------ rounds */

  async wire(): Promise<void> {
    const { page } = this;
    let dealt: unknown = null;
    page.on("requestfinished", (request) => {
      const name = serverFnName(request.url());
      if (!/practiceGenerate|practiceCheckWord|practiceCheckMoves/.test(name)) return;
      void (async () => {
        const response = await request.response();
        if (!response) return;
        const raw = decode(await response.text()) as Loose;
        const result = raw?.result !== undefined ? raw.result : raw;
        if (/practiceGenerate/.test(name)) dealt = result?.puzzle ?? null;
        else if (/practiceCheckWord/.test(name)) this.words.push(result);
        else this.moves.push(result);
      })().catch((e: Error) => console.log(`  (${name.slice(-60)}: ${e.message})`));
    });
    await page.routeWebSocket(() => true, () => undefined);
    await onlyLocal(page);
    await page.route("**/_serverFn/**", (route) => {
      const request = route.request();
      if (/practiceGenerate/.test(serverFnName(request.url()))) return route.continue({ postData: exampleBody(request.postData() ?? "") });
      // No demo in the intro while recording: it would play the last one under the button.
      if (/getIntroDemo/.test(serverFnName(request.url()))) return route.abort();
      return route.continue();
    });
    this.dealt = () => dealt;
  }
  private dealt: () => unknown = () => null;

  /** Opens a fresh round of the example, up to its first live tick. A second call starts another run. */
  async open(): Promise<void> {
    this.followed = -1; // a fresh round counts its ticks from the start
    const { page } = this;
    this.idle = false;
    // A thumb still down as a page goes is never felt on the next one.
    if (this.down) await this.release();
    this.down = false;
    if (this.size.w && this.engine) await this.closeRun();
    if (this.engine) await page.clock.resume().catch(() => undefined);
    await page.goto(`${this.origin}/practice?game=${encodeURIComponent(this.game)}`, { waitUntil: "domcontentloaded" });
    const start = page.getByRole("button", { name: /^(Ready|Play)$/ }).first();
    await start.waitFor({ timeout: 240_000 });
    this.log("dealt");
    await page.waitForTimeout(1200);
    await start.click();
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 60_000 });
    this.log("on the board");
    if (this.engine) {
      await page.clock.pauseAt(await page.evaluate(() => Date.now() + 400));
      await page.locator("[data-game-region] canvas, [data-game-region] [data-game-arena]").first().waitFor({ state: "attached", timeout: 60_000 });
    }
    if (JSON.stringify(this.dealt()) !== JSON.stringify(this.pub)) throw new Error(`${this.game}: the page was not dealt this tree's example`);
    await page.evaluate(`(${PAGE_SIDE})(${JSON.stringify({ engine: this.engine })})`);
    if (this.engine) {
      this.followed = -1;
      // The game's code and pictures may still be on their way: the stopped clock waits for them, a tick at a time.
      for (let i = 0; (await this.state()) === null; i++) {
        if (i > 200) throw new Error(`${this.game}: its sim never started`);
        await page.waitForTimeout(100);
        if (i % 5 === 4) await this.step();
      }
      this.log(`first seen at tick ${await this.tick()}`);
    }
    const info = await page.evaluate(() => {
      const sd = (window as Loose).__sd;
      const region = sd.region as HTMLElement;
      const r = region.getBoundingClientRect();
      const shell = region.closest("[data-puzzle-play], [data-arcade-play]");
      const attrs: Record<string, string> = {};
      for (const name of ["data-category", "data-puzzle-surface", "data-puzzle-screen", "data-puzzle-play", "data-arcade-screen", "data-arcade-play", "data-board-fill", "data-particle-shape"]) {
        const v = shell?.getAttribute(name);
        if (v !== null && v !== undefined) attrs[name] = v;
      }
      const p = sd.props();
      // The play screen round it: the shell, the column's padding and what stands above the region.
      const layout = region.parentElement!;
      const column = layout.closest("[data-shell-column]") as HTMLElement;
      const box = (shell ?? column).getBoundingClientRect();
      const css = getComputedStyle(column);
      const px = (v: string) => Math.round(parseFloat(v) * 10) / 10 || 0;
      const top = layout.getBoundingClientRect().top;
      let head = 0;
      for (let el = region.previousElementSibling as HTMLElement | null; el; el = el.previousElementSibling as HTMLElement | null) {
        const b = el.getBoundingClientRect();
        if (getComputedStyle(el).position !== "absolute" && b.height) head = Math.max(head, b.bottom - top);
      }
      const round = (v: number) => Math.round(v * 10) / 10;
      const place = { w: round(box.width), h: round(box.height), x: round(r.left - box.left), y: round(r.top - box.top), pad: [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(px), head: round(head) };
      return { place, w: Math.round(r.width), h: Math.round(r.height), attrs, epoch: (p?.phaseStartedAt as number) ?? 0, key: (p?.stateKey as string) ?? "" };
    });
    this.size = { w: info.w, h: info.h };
    this.shell = info.place as StagedDemoLog["shell"];
    this.frame = { attrs: info.attrs };
    if (!this.epoch) this.epoch = info.epoch;
    this.shift = info.epoch - this.epoch;
    this.stateKey = info.key;
    this.log(`round open, region ${info.w}x${info.h} in ${JSON.stringify(info.place)}`);
  }
  private shift = 0;
  private stateKey = "";

  private async closeRun(): Promise<void> {
    const run = await this.page.evaluate(() => {
      const sd = (window as Loose).__sd;
      const tick = sd.state()?.tick ?? Math.max(0, still.tick);
      return { tick, field: sd.taps ? sd.taps.join(",") : sd.log ? sd.encode(sd.log) : "" };
    });
    this.runs.push(`${(this.puzzle as { seed?: number }).seed ?? 0}|0|${run.field}|${run.tick}|`);
  }

  /* ------------------------------------------------------------ time */

  /** The arcade sim's state now (a copy), or a puzzle stage's kept inputs by name. */
  async state<T = Loose>(): Promise<T> {
    if (this.engine) return (await this.page.evaluate(() => (window as Loose).__sd.state())) as T;
    return (await this.page.evaluate(async (key) => {
      const { captureStageState, decodeStageValue } = (window as Loose).__stagedModules["/src/lib/duel/stageState.ts"];
      return decodeStageValue(captureStageState(key));
    }, this.stateKey)) as T;
  }

  async tick(): Promise<number> {
    return this.page.evaluate(() => ((window as Loose).__sd.state()?.tick ?? 0) as number);
  }

  /** Steps an arcade round `n` sim ticks. */
  async step(n = 1): Promise<void> {
    if (n <= 0) return;
    this.busy();
    this.debt += TICK_MS * n;
    const ms = Math.floor(this.debt);
    this.debt -= ms;
    await this.page.clock.runFor(ms);
  }
  private debt = 0;

  /** Waits: an arcade round's sim time, a puzzle's real time. */
  async wait(ms: number): Promise<void> {
    this.busy();
    if (this.engine) return this.step(Math.max(1, Math.round(ms / TICK_MS)));
    await this.page.waitForTimeout(ms);
    if (!this.timed) await this.page.evaluate((by) => void ((window as Loose).__sd.clock = ((window as Loose).__sd.clock ?? performance.now()) + by), ms);
  }
  /**
   * Whether the board runs on time, so its touches are stamped with the real clock. Any other puzzle's are stamped with the
   * waits its script asks for: a busy machine takes longer over them, and the demo plays them at the pace meant.
   */
  private get timed(): boolean {
    return TIMED.has(this.game);
  }

  /**
   * Follows a planned run (a proof's planner: scripts/*-player.ts and the like) with the finger until sim tick `until`:
   * `at` holds, by the tick an input lands on, what the finger does just before it.
   */
  async follow(at: ReadonlyMap<number, () => Promise<void>>, until: number): Promise<void> {
    const ticks = [...at.keys()].sort((a, b) => a - b);
    for (let now = await this.tick(); now < until; ) {
      // Those whose ticks went by (the round's first moments, before the recorder takes over), now and in their order: a
      // lift or a move whose press was left out would be refused.
      for (const missed of ticks.filter((t) => t > this.followed && t <= now)) {
        if (now - missed > 2) console.log(`    late: tick ${missed}'s touch was made on ${now}`);
        await at.get(missed)!();
      }
      this.followed = Math.max(this.followed, now);
      // (Once each: on a busy machine the round may not have moved on since the last one.)
      if (now + 1 > this.followed && at.has(now + 1)) {
        this.followed = now + 1;
        await at.get(now + 1)!();
        await this.step(CREEP);
      } else {
        const next = ticks.find((t) => t > now + 1) ?? until;
        // The first long step can run over by some ticks (the round catches up on its start): it stops short, then looks again.
        const gap = Math.min(next - 1, until) - now;
        // A whole tick's step can hold two frames, so the last few ticks go by in quarters: never one past a touch.
        await this.step(gap > 40 ? gap - 30 : gap > 4 ? gap - 3 : CREEP);
      }
      now = await this.tick();
      if (await this.over()) return;
    }
  }
  private followed = -1;
  /** The round's sim no longer moves (it is over). */
  private lastTick = -1;
  private still = 0;
  private async over(): Promise<boolean> {
    const t = await this.tick();
    this.still = t === this.lastTick ? this.still + 1 : 0;
    this.lastTick = t;
    return this.still > 40 / CREEP;
  }

  /** Steps until `test` holds for the sim's state (at most `max` ticks): true when it did. */
  async skipTo(test: (state: Loose) => boolean, max = 3600, each?: (state: Loose) => Promise<void> | void): Promise<boolean> {
    for (let i = 0; i <= max; i++) {
      const s = await this.state();
      if (test(s)) return true;
      if (each) await each(s);
      await this.step();
    }
    return false;
  }

  /* ------------------------------------------------------------ touches */

  async pt(target: Target, fx = 0.5, fy = 0.5): Promise<Pt> {
    if (Array.isArray(target)) return target;
    const loc = typeof target === "string" ? this.page.locator(`[data-game-region] ${target}`).filter({ visible: true }).first() : target;
    const box = await loc.boundingBox({ timeout: 5_000 });
    if (!box) throw new Error(`${this.game}: nothing to touch at ${String(target)}`);
    return [box.x + box.width * fx, box.y + box.height * fy];
  }

  /** The control or square with this text, in the play region. */
  text(value: string | RegExp, sel = "button"): Locator {
    return this.page.locator(`[data-game-region] ${sel}`).filter({ hasText: value, visible: true }).first();
  }

  /** A point of an arcade game's world (its own units) on the page. */
  async world(x: number, y: number): Promise<Pt> {
    const a = await this.page.evaluate(() => {
      const el = (window as Loose).__sd.region.querySelector("[data-game-arena]") as HTMLElement;
      const slot = el.closest("[data-arena-slot]") as HTMLElement | null;
      const style = getComputedStyle(slot ?? el);
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, w: r.width, h: r.height, ww: Number(style.getPropertyValue("--arena-w")) || r.width, wh: Number(style.getPropertyValue("--arena-h")) || r.height };
    });
    return [a.l + (x / a.ww) * a.w, a.t + (y / a.wh) * a.h];
  }

  private busy(): void {
    if (!this.inClip) this.idle = false;
  }
  private async touch(type: "touchStart" | "touchMove" | "touchEnd", at: Pt | null): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: at ? [{ x: at[0], y: at[1], radiusX: 6, radiusY: 6, force: 1, id: 1 }] : [] });
    if (at) this.finger = at;
    this.down = at !== null;
    this.busy();
  }
  async press(target: Target, fx?: number, fy?: number): Promise<void> {
    await this.touch("touchStart", await this.pt(target, fx, fy));
  }
  async move(target: Target, fx?: number, fy?: number): Promise<void> {
    await this.touch("touchMove", await this.pt(target, fx, fy));
  }
  async release(): Promise<void> {
    await this.touch("touchEnd", null);
  }
  /** Both thumbs of a game held with two (Hover): which are down now, left and right, each at its own place. */
  async thumbs(left: Pt | null, right: Pt | null): Promise<void> {
    const at = (p: Pt, i: number) => ({ x: p[0], y: p[1], radiusX: 6, radiusY: 6, force: 1, id: i + 1 });
    const now = [left, right];
    const send = (type: "touchStart" | "touchEnd", touchPoints: ReturnType<typeof at>[]) => this.cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    for (const [i, was] of this.two.entries()) if (was && !now[i]) await send("touchEnd", [at(was, i)]);
    if (now.some((p, i) => p && !this.two[i])) await send("touchStart", now.flatMap((p, i) => (p ? [at(p, i)] : [])));
    this.two = [left, right];
    this.busy();
  }
  private two: [Pt | null, Pt | null] = [null, null];
  /** From here on both thumbs' touches are kept, each in its own list. */
  async bothThumbs(): Promise<void> {
    await this.page.evaluate(() => void ((window as Loose).__sd.second = []));
  }

  /** A tap: down, `hold` ms, up, then `after` ms before the next thing. */
  async tap(target: Target, opts: { hold?: number; after?: number; fx?: number; fy?: number } = {}): Promise<void> {
    await this.press(target, opts.fx, opts.fy);
    await this.wait(opts.hold ?? 90);
    await this.release();
    await this.wait(opts.after ?? 450);
  }

  /** Moves the finger that is down to a point over `ms`, evenly eased. */
  async glide(target: Target, ms: number): Promise<void> {
    const to = await this.pt(target);
    const from = this.finger ?? to;
    const step = this.engine ? TICK_MS : 24;
    const n = Math.max(1, Math.round(ms / step));
    for (let i = 1; i <= n; i++) {
      const f = i / n;
      const e = f < 0.5 ? 2 * f * f : 1 - (1 - f) * (1 - f) * 2;
      await this.touch("touchMove", [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]);
      await this.wait(step);
    }
  }

  /** A drag through `points`, the first where it lands, over `ms` in all; `hold` ms before it moves and before it lifts. */
  async drag(points: Target[], ms: number, opts: { hold?: number; end?: number; after?: number } = {}): Promise<void> {
    await this.press(points[0]!);
    if (opts.hold) await this.wait(opts.hold);
    for (const p of points.slice(1)) await this.glide(p, ms / (points.length - 1));
    if (opts.end) await this.wait(opts.end);
    await this.release();
    await this.wait(opts.after ?? 400);
  }

  /* ------------------------------------------------------------ clips */

  /** The demo's frame hugs what the board fills at each clip's start and end; call this to keep the whole play region. */
  wholeRegion(): void {
    this.fullCrop = true;
  }

  /** Lights a box over the demo from now (a target, or a page box), for `ms`. */
  async light(kind: StagedLight["kind"], targets: (Target | { box: [number, number, number, number] })[], ms: number, extra: Partial<StagedLight> & { pad?: number; delay?: number } = {}): Promise<void> {
    const { pad = 0, delay = 0, ...rest } = extra;
    const r = await this.region();
    const at: StagedLight["at"] = [];
    for (const target of targets) {
      let b: { x: number; y: number; width: number; height: number } | null;
      if (typeof target === "object" && "box" in target) b = { x: target.box[0], y: target.box[1], width: target.box[2], height: target.box[3] };
      else if (Array.isArray(target)) b = { x: target[0] - 20, y: target[1] - 20, width: 40, height: 40 };
      else b = await (typeof target === "string" ? this.page.locator(`[data-game-region] ${target}`).filter({ visible: true }).first() : target).boundingBox();
      if (!b) throw new Error(`${this.game}: nothing to light at ${String(target)}`);
      at.push([(b.x - pad - r.x) / r.w, (b.y - pad - r.y) / r.h, (b.width + pad * 2) / r.w, (b.height + pad * 2) / r.h].map((v) => Math.round(v * 1e5) / 1e5) as [number, number, number, number]);
    }
    this.lights.push({ kind, t: Math.round((await this.now()) - this.clipZero + delay), ms, at, ...rest });
  }

  private now = (): Promise<number> => this.page.evaluate(() => (window as Loose).__sd.now() as number);
  private region = (): Promise<{ x: number; y: number; w: number; h: number }> =>
    this.page.evaluate(() => {
      const r = (window as Loose).__sd.region.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    });

  private async noteCrop(): Promise<void> {
    if (this.engine) return;
    const b = await this.page.evaluate(async () => {
      const { paintedBounds } = (window as Loose).__stagedModules["/src/components/moments/demoBounds.ts"];
      return paintedBounds((window as Loose).__sd.region);
    });
    if (b) this.crops.push(b);
  }

  /**
   * One stage of the demo: what `play` does is recorded under `caption`. `place` (1 first) shows it elsewhere than in the
   * order it was played: a moment that came late in a run may open the demo. `landed` is where a finger held from before
   * first went down, for a control drawn round that place (a stick): it goes down there and is at once where it is.
   */
  async clip(caption: string, play: () => Promise<void>, opts: { place?: number; landed?: Pt } = {}): Promise<void> {
    this.places.push(opts.place ?? this.places.length + 1);
    const on = this.idle;
    this.inClip = true;
    // A finger already down shows from the clip's first frame.
    const r0 = this.down ? await this.region() : null;
    const touch = (kind: 0 | 1, [x, y]: Pt) => [kind, 0, Math.round(((x - r0!.x) / r0!.w) * 1e5) / 1e5, Math.round(((y - r0!.y) / r0!.h) * 1e5) / 1e5];
    const landed = opts.landed && !on ? opts.landed : null;
    const held = r0 ? (landed ? [touch(0, landed), touch(1, this.finger!)] : [touch(on ? 1 : 0, this.finger!)]) : [];
    const start = await this.page.evaluate(async ({ engine, held, two }) => {
      const sd = (window as Loose).__sd;
      sd.touches = held;
      if (sd.second) {
        // A thumb already down shows from the clip's first frame.
        const r = sd.region.getBoundingClientRect();
        const down = (p: Pt | null) => (p ? [[0, 0, Math.round(((p[0] - r.left) / r.width) * 1e5) / 1e5, Math.round(((p[1] - r.top) / r.height) * 1e5) / 1e5]] : []);
        sd.touches = down(two[0]);
        sd.second = down(two[1]);
      }
      const p = sd.props();
      let state: string | undefined;
      if (!engine) {
        const { captureStageState } = (window as Loose).__stagedModules["/src/lib/duel/stageState.ts"];
        state = captureStageState(p.stateKey);
      }
      const pre = state === "{}" && sd.all.length ? sd.all.slice() : null;
      sd.zero = sd.now();
      sd.on = true;
      return { pre, zero: sd.zero as number, tick: engine ? (sd.state().tick as number) : 0, at: engine ? 0 : Date.now() - (p?.phaseStartedAt ?? Date.now()), state };
    }, { engine: this.engine, held, two: this.two });
    if (on) this.clips[this.clips.length - 1]!.ms += Math.round(start.zero - this.lastEnd);
    this.clipZero = start.zero;
    if (!this.clips.length) {
      mkdirSync(BOXES_DIR, { recursive: true });
      writeFileSync(`${BOXES_DIR}/${this.game}.json`, JSON.stringify(await this.page.evaluate(PLAY_BOXES)));
    }
    this.lights = [];
    const words = this.words.length;
    const moves = this.moves.length;
    const run = this.runs.length;
    await this.noteCrop();
    await play();
    if (!this.engine) await this.wait(30);
    const end = await this.page.evaluate(() => {
      const sd = (window as Loose).__sd;
      sd.on = false;
      const now = sd.now();
      return { now, ms: now - sd.zero, touches: sd.touches as StagedTouch[], second: sd.second as StagedTouch[] | null };
    });
    await this.noteCrop();
    const clip: StagedClip = { caption, ms: Math.round(end.ms), touches: end.touches };
    if (end.second?.length) clip.second = end.second;
    if (this.lights.length) clip.lights = this.lights;
    this.inClip = false;
    this.idle = true;
    this.lastEnd = end.now;
    if (on) clip.on = 1;
    if (this.engine) Object.assign(clip, { run, from: start.tick });
    else {
      clip.at = Math.round(start.at);
      if (start.pre && !on) clip.pre = start.pre;
      else if (start.state && !on) clip.state = this.shift ? await this.shiftBack(start.state) : start.state;
      if (this.words.length > words) clip.verdicts = this.words.slice(words) as never;
      if (this.moves.length > moves) clip.moves = this.moves.slice(moves).map((m) => JSON.stringify(m ?? null));
    }
    if (!this.engine && !on && start.state === "{}" && start.pre) console.log(`  NOTE ${this.game}: clip "${caption}" starts on a cut, and the stage keeps no inputs: its ${start.pre.length} earlier touches are played again at once (watch that it lands on the same board; a board that runs on time needs its clips to follow straight on)`);
    this.clips.push(clip);
    this.log(`clip "${caption}" ${(clip.ms / 1000).toFixed(1)} s, ${clip.touches.length} touches${this.engine ? `, tick ${start.tick}` : ""}`);
  }

  /** The last clip did not come out as it was meant to: it goes, and the play carries on to the next good moment. */
  dropClip(): void {
    this.clips.pop();
    this.places.pop();
    this.idle = false;
    this.log("dropped it");
  }

  /** A second round's kept times, moved to the first's clock (the demo has one epoch). */
  private async shiftBack(state: string): Promise<string> {
    return this.page.evaluate(
      async ({ state, by }) => {
        const { fillStageState, captureStageState, clearStageState } = (window as Loose).__stagedModules["/src/lib/duel/stageState.ts"];
        const { shiftClock } = (window as Loose).__stagedModules["/src/lib/demo/staged.ts"];
        fillStageState("staged-shift", state, (v: unknown) => shiftClock(v, by));
        const out = captureStageState("staged-shift");
        clearStageState("staged-shift");
        return out as string;
      },
      { state, by: -this.shift },
    );
  }

  /** What there is to touch and read on the board now (--look): a script's first questions. */
  async look(path: string): Promise<void> {
    await this.wait(600);
    await this.page.screenshot({ path });
    const lines = await this.page.evaluate(() => {
      const sd = (window as Loose).__sd;
      const out: string[] = [];
      const seen = new Map<string, number>();
      for (const el of sd.region.querySelectorAll("*") as NodeListOf<HTMLElement>) {
        const attrs = [...el.attributes].filter((a) => /^(aria-label|role|data-(?!fx|testid|tsd))/.test(a.name)).map((a) => (a.value && a.value.length < 60 ? `${a.name}="${a.value}"` : a.name));
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join(" ").trim();
        if (!attrs.length && !own && el.tagName !== "BUTTON") continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const kind = `${el.tagName} ${attrs.map((a) => a.split("=")[0]).join(" ")}`;
        const n = (seen.get(kind) ?? 0) + 1;
        seen.set(kind, n);
        if (n > 5) continue;
        out.push(`${el.tagName.toLowerCase()} ${attrs.join(" ")} ${own ? `"${own.slice(0, 40)}"` : ""} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}]`);
      }
      for (const [k, n] of seen) if (n > 5) out.push(`  (${n} of: ${k})`);
      return out;
    });
    console.log(lines.join("\n"));
    const text = JSON.stringify(await this.state(), (_k, v) => (Array.isArray(v) && v.length > 6 ? [...v.slice(0, 3), `…${v.length}`] : v));
    console.log(`state ${text?.slice(0, 2500)}`);
    console.log(`puzzle ${JSON.stringify(this.puzzle, (_k, v) => (Array.isArray(v) && v.length > 40 ? [...v.slice(0, 10), `…${v.length}`] : v)).slice(0, 2500)}`);
  }

  async finish(): Promise<StagedFixture> {
    if (this.engine) await this.closeRun();
    const { w, h } = this.size;
    const played = this.clips;
    this.clips = played.map((clip, i) => ({ clip, i })).sort((a, b) => this.places[a.i]! - this.places[b.i]! || a.i - b.i).map(({ clip }) => clip);
    this.clips.forEach((clip, i) => {
      if (clip.on && this.clips[i - 1] !== played[played.indexOf(clip) - 1]) throw new Error(`clip "${clip.caption}" follows straight on from the one played before it, so they stay together`);
    });
    let crop: StagedDemoLog["crop"];
    if (!this.engine && !this.fullCrop && this.crops.length) {
      const pad = 6;
      const x = Math.max(0, Math.floor(Math.min(...this.crops.map((c) => c.x)) - pad));
      const y = Math.max(0, Math.floor(Math.min(...this.crops.map((c) => c.y)) - pad));
      const right = Math.min(w, Math.ceil(Math.max(...this.crops.map((c) => c.x + c.w)) + pad));
      const bottom = Math.min(h, Math.ceil(Math.max(...this.crops.map((c) => c.y + c.h)) + pad));
      if (right - x < w * 0.97 || bottom - y < h * 0.97) crop = { x, y, w: right - x, h: bottom - y };
    }
    const used = new Set(this.clips.map((c) => c.run ?? 0));
    return {
      game: this.game,
      stamps: stampSignature(this.pub),
      digest: digestOf(this.pub),
      puzzle: this.pub,
      log: {
        staged: 1,
        w,
        h,
        shell: this.shell,
        clips: this.clips,
        ...(this.engine ? { runs: this.runs.map((r, i) => (used.has(i) ? r : `${r.split("|")[0]}|0||1|`)) } : { epoch: this.epoch }),
        ...(crop ? { crop } : {}),
        ...(this.frame ? { frame: this.frame } : {}),
      },
    };
  }
}

/** A line about a fixture: length, clips, stamps against today's. */
export function describe(f: StagedFixture): string {
  const ms = f.log.clips.reduce((s, c) => s + c.ms, 0);
  const today = dealtSignature(f.game);
  return `${f.game} (${puzzleDef(f.game as PuzzleType).category}): ${f.log.clips.length} clips, ${(ms / 1000).toFixed(1)} s, ${(JSON.stringify(f.log).length / 1024).toFixed(0)} KB${f.stamps === today ? "" : ` STAMPS ${f.stamps} not today's ${today}`}`;
}
