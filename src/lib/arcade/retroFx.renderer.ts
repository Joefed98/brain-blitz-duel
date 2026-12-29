/**
 * The Retro overhaul's in-world effects (phase 2 step 4, stage 2, 15 Nov 2026; docs/design/retro-overhaul.md): the
 * small physical moments on the pieces themselves (a paddle's dip, a brick's crack, a thrust puff, a shield shattering)
 * that the shared success layer (arcadeFx.renderer.ts: pops, banners, edge pulses) does not draw. The effects kit
 * (src/lib/fx/kit.ts) is for DOM pieces; inside a canvas game the game's renderer draws its own (the kit's README).
 *
 * Display only, like every renderer: an event log per canvas and game remembers when a counter the sim already keeps
 * rose (in sim ticks, so a replay at any speed draws the same moment at the same place), and each effect is drawn from
 * its age. Nothing here reads a clock, writes a state or changes an input. Every primitive draws whole-pixel blocks, so
 * the effects stay retro; none draws over the HUD, and none lasts past half a second but a wall-clear payoff.
 *
 * Reduced motion: effects that travel (sparks, shards, streaks) draw a short still flash instead (`fx.still`); reduced
 * effects (a slow phone, the battery saver) halve the particles.
 */
import { cutSince } from "./demoFeed";
import { reducedMotion } from "./art.renderer";
import { arcadeFxMomentUntil, arcadeFxNow } from "./arcadeFx.renderer";
import { retroText, retroTextFloor } from "./retro.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndMarqueeAge } from "@/lib/roundEnd/run";

export interface RetroFxEvent {
  kind: string;
  /** The sim tick it happened on. */
  tick: number;
  x: number;
  y: number;
  /** A size, count or step for the effect (the combo step, the hit's strength…). */
  n: number;
  /** An optional colour. */
  c?: string;
  /** An optional second point (a streak's start, a bolt's direction). */
  x2?: number;
  y2?: number;
}

interface Memo {
  tick: number;
  counts: Map<string, number>;
  list: RetroFxEvent[];
  /** Any state the game's effects keep between frames (the last hit lane, a combo's step…). */
  keep: Map<string, number>;
}

/** The longest any logged effect is kept (ticks): the payoffs at the end are the longest. */
const KEEP_TICKS = 240;
const MAX_EVENTS = 48;

const memos = new WeakMap<CanvasRenderingContext2D, Map<string, Memo>>();

export interface RetroFx {
  /** The sim tick being drawn. */
  tick: number;
  /** Reduced motion: travelling effects draw still. */
  still: boolean;
  /** Reduced effects: fewer particles. */
  lite: boolean;
  /**
   * When `count` has risen since the last frame drawn, log one event (or the ones `make` returns) at this tick.
   * The first frame drawn only records the count, so a reveal or a joined-late frame logs nothing.
   */
  rise(name: string, count: number, make: (delta: number, before: number) => Omit<RetroFxEvent, "tick" | "kind"> | null): void;
  /** Log an event now (a moment found by comparing positions rather than a counter). */
  log(kind: string, e: Omit<RetroFxEvent, "tick" | "kind">): void;
  /** Each logged event of this kind younger than `life` ticks, with its age 0…1 and in ticks. */
  each(kind: string, life: number, draw: (e: RetroFxEvent, age: number, ticks: number) => void): void;
  /** The youngest logged event of this kind younger than `life`, or null. */
  latest(kind: string, life: number): { e: RetroFxEvent; age: number } | null;
  /** A number kept between frames (a combo step, a remembered position); `set` returns the value. */
  get(key: string, fallback: number): number;
  set(key: string, value: number): number;
}

/**
 * The effects log for one game on one canvas. A tick that goes backwards (a new run, practice's Play again, a reveal
 * drawn after the live round) starts a fresh log.
 */
export function retroFx(ctx: CanvasRenderingContext2D, game: string, tick: number): RetroFx {
  let games = memos.get(ctx);
  if (!games) {
    games = new Map();
    memos.set(ctx, games);
  }
  let memo = games.get(game);
  if (!memo || cutSince(memo) || tick < memo.tick) {
    memo = { tick, counts: new Map(), list: [], keep: new Map() };
    games.set(game, memo);
  }
  const m = memo;
  const fresh = m.tick !== tick;
  m.tick = tick;
  if (fresh && m.list.length) m.list = m.list.filter((e) => tick - e.tick < KEEP_TICKS);
  const push = (e: RetroFxEvent) => {
    m.list.push(e);
    if (m.list.length > MAX_EVENTS) m.list.splice(0, m.list.length - MAX_EVENTS);
  };
  return {
    tick,
    still: reducedMotion(),
    lite: arcadeReducedEffects(),
    rise(name, count, make) {
      const before = m.counts.get(name);
      m.counts.set(name, count);
      if (before === undefined || count <= before) return;
      const e = make(count - before, before);
      if (e) push({ ...e, kind: name, tick });
    },
    log(kind, e) {
      push({ ...e, kind, tick });
    },
    each(kind, life, draw) {
      for (const e of m.list) {
        if (e.kind !== kind) continue;
        const t = tick - e.tick;
        if (t < 0 || t >= life) continue;
        draw(e, t / life, t);
      }
    },
    latest(kind, life) {
      for (let i = m.list.length - 1; i >= 0; i--) {
        const e = m.list[i]!;
        if (e.kind !== kind) continue;
        const t = tick - e.tick;
        if (t >= 0 && t < life) return { e, age: t / life };
        return null;
      }
      return null;
    },
    get(key, fallback) {
      return m.keep.get(key) ?? fallback;
    },
    set(key, value) {
      m.keep.set(key, value);
      return value;
    },
  };
}

/** A small seeded hash for scattering particles the same way every frame of one event. */
function scatter(seed: number, i: number): number {
  let h = Math.imul((seed | 0) ^ Math.imul(i + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
}

/** Pixel sparks flying out from a point (under reduced motion, a still star of blocks that fades). */
export function fxSparks(
  fx: RetroFx,
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  colour: string,
  opts: { n?: number; spread?: number; seed?: number; size?: number; up?: boolean } = {},
): void {
  if (age < 0 || age >= 1) return;
  const n = Math.max(2, Math.round((opts.n ?? 6) * (fx.lite ? 0.5 : 1)));
  const spread = opts.spread ?? 14;
  const size = opts.size ?? 2;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 1 - age;
  for (let i = 0; i < n; i++) {
    const a = opts.up ? -Math.PI * (0.15 + 0.7 * scatter(opts.seed ?? 0, i)) : 2 * Math.PI * scatter(opts.seed ?? 0, i);
    const d = fx.still ? spread * 0.35 : (2 + spread * (0.6 + 0.4 * scatter((opts.seed ?? 0) + 7, i))) * Math.sqrt(age);
    block(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d + (fx.still ? 0 : 6 * age * age), size);
  }
  ctx.restore();
}

/** A soft puff: a ring of blocks that grows and thins (a thrust, a jet, a landing's dust). */
export function fxPuff(fx: RetroFx, ctx: CanvasRenderingContext2D, x: number, y: number, age: number, colour: string, r = 6): void {
  if (age < 0 || age >= 1) return;
  const rr = fx.still ? r * 0.7 : r * (0.4 + 0.8 * age);
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 0.55 * (1 - age);
  const n = fx.lite ? 5 : 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    block(ctx, x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.6, 2);
  }
  ctx.restore();
}

/** A ring that opens from r0 to r1 and fades (a pickup, a power-up, a lock lamp). */
export function fxRing(fx: RetroFx, ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, age: number, colour: string, width = 2): void {
  if (age < 0 || age >= 1) return;
  const r = fx.still ? (r0 + r1) / 2 : r0 + (r1 - r0) * (1 - (1 - age) * (1 - age));
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.globalAlpha = 0.9 * (1 - age);
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), Math.max(1, r), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A straight streak from (x0, y0) to (x1, y1) that fades from its start (a hard drop, a dash, a shot's column). */
export function fxStreak(
  fx: RetroFx,
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  age: number,
  colour: string,
  width = 2,
): void {
  if (age < 0 || age >= 1) return;
  ctx.save();
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, colour);
  ctx.strokeStyle = g;
  ctx.globalAlpha = (fx.still ? 0.5 : 0.85) * (1 - age);
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(Math.round(x0), Math.round(y0));
  ctx.lineTo(Math.round(x1), Math.round(y1));
  ctx.stroke();
  ctx.restore();
}

/** A rectangle washed with a colour that fades (a flipper face, a hit flash on a ship, a lit deck). */
export function fxFlash(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, age: number, colour: string, peak = 0.8): void {
  if (age < 0 || age >= 1) return;
  ctx.save();
  ctx.globalAlpha = peak * (1 - age);
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  ctx.restore();
}

/**
 * A crack drawn inside a rectangle, deeper by `level` (1…4): jagged 1 px pixel lines from a seeded point, so a 2- or
 * 3-hit brick reads its state at a glance. Never past the rectangle.
 */
export function fxCrack(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, level: number, seed: number, colour = "rgba(0,0,0,0.55)"): void {
  if (level <= 0 || w < 4 || h < 4) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = colour;
  const ox = x + w * (0.3 + 0.4 * scatter(seed, 0));
  const oy = y + h * (0.3 + 0.4 * scatter(seed, 1));
  const arms = Math.min(4, 1 + level);
  for (let a = 0; a < arms; a++) {
    let cx = ox;
    let cy = oy;
    const dir = (a / arms) * Math.PI * 2 + scatter(seed, 10 + a);
    const len = Math.min(w, h * 3) * (0.25 + 0.12 * level);
    const steps = Math.max(2, Math.round(len / 2));
    for (let i = 0; i < steps; i++) {
      const wob = (scatter(seed, 20 + a * 16 + i) - 0.5) * 1.6;
      cx += Math.cos(dir + wob) * 2;
      cy += Math.sin(dir + wob) * 1.2;
      ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
    }
  }
  ctx.restore();
}

/** Shards: blocks breaking outward and falling (a shield shattering, the comet breaking up, a life icon breaking). */
export function fxShards(
  fx: RetroFx,
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
  colour: string,
  opts: { n?: number; r?: number; seed?: number; size?: number } = {},
): void {
  if (age < 0 || age >= 1) return;
  const n = Math.max(3, Math.round((opts.n ?? 10) * (fx.lite ? 0.5 : 1)));
  const r = opts.r ?? 10;
  const size = opts.size ?? 3;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.globalAlpha = 1 - age * age;
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * ((i + scatter(opts.seed ?? 0, i) * 0.6) / n);
    const d = fx.still ? r : r + 18 * age * (0.6 + 0.4 * scatter((opts.seed ?? 0) + 3, i));
    const fall = fx.still ? 0 : 22 * age * age;
    block(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d + fall, size);
  }
  ctx.restore();
}

/** How long the Retro round-end payoffs play (stage 3 of the Retro overhaul): the stage holds the submit this long. */
export const RETRO_PAYOFF_MS = 1600;
export const WORLD_END_MS = 950;
const endMemos = new WeakMap<object, Map<string, { tick: number; at: number }>>();

/**
 * The round-end payoff's clock (stage 3 of the Retro overhaul; display only): milliseconds since this canvas first drew
 * the run ended (`ended`), or null while it runs. The sim's clock has stopped by then, so the payoff is timed on the
 * presentation clock while the stage holds the submit (`ArcadeCanvasStage` `endHoldMs`, RETRO_PAYOFF_MS). Under reduced
 * motion it answers the payoff's end at once, so the still final frame shows.
 */
export function retroEndAge(ctx: object, game: string, ended: boolean, tick: number): number | null {
  let games = endMemos.get(ctx);
  if (!games) endMemos.set(ctx, (games = new Map()));
  if (!ended) {
    games.delete(game);
    return null;
  }
  let m = games.get(game);
  // The shared success layer's clock (performance.now in play), so a finish's wait for the game's own moment and its
  // age are read on one clock.
  const now = arcadeFxNow();
  if (!m || cutSince(m) || tick < m.tick) games.set(game, (m = { tick, at: now }));
  return reducedMotion() ? RETRO_PAYOFF_MS : now - m.at;
}

/** A count rising to `target` over the payoff's first second (the round-end tallies). */
export function countUp(target: number, age: number): number {
  return Math.round(target * Math.min(1, Math.max(0, age) / 1000));
}

/**
 * The round-end payoff's banner (stage 3 of the Retro overhaul): a title in the pixel font, gold with a dark outline,
 * and a line under it at the world's on-screen floor, faded in over the payoff's first 200 ms.
 */
export function retroPayoffBanner(ctx: CanvasRenderingContext2D, width: number, y: number, title: string, line: string, age: number, colour = "#FFD84A"): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, age) / 200);
  const size = Math.max(retroTextFloor(), Math.min(24, Math.floor((width - 24) / (title.length * 1.05))));
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as const) retroText(ctx, title, width / 2 + dx, y + dy, size, "#140A26", "center");
  retroText(ctx, title, width / 2, y, size, colour, "center", 4);
  if (line) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) retroText(ctx, line, width / 2 + dx, y + size + 12 + dy, retroTextFloor() + 2, "#140A26", "center");
    retroText(ctx, line, width / 2, y + size + 12, retroTextFloor() + 2, "#FFFFFF", "center");
  }
  ctx.restore();
}

/** One count on the every-run marquee: a label and the run's own number (counted up), or a fixed value. */
export interface RetroMarqueeStat {
  label: string;
  value: number;
  /** Written after the number ("/ 81", "%"). */
  suffix?: string;
}

/** The every-run finish's look: its accent (the game's neon) and where its band sits. */
export interface RetroMarqueeLook {
  /** The marquee's neon: edges, bulbs, title. */
  accent: string;
  /** The band's centre (world px); default the middle of the world. */
  y?: number;
  /** Dim the world behind it (0…1, default 0.55). */
  dim?: number;
  /** No canvas blur (Meteor draws none: snake-renderer-check); the neon edges are drawn doubled instead. */
  noBlur?: boolean;
}

const MARQUEE_INK = "#0B0618";
const BULB_STEP_MS = 90;

/**
 * Stage 12 F4 (4 Dec 2026, Joe's art direction: every run gets a designed finish, bold colour, glow and motion): the
 * Retro family's every-run finish, a neon marquee drawn over the stopped world while the stage holds the submit
 * (RETRO_PAYOFF_MS, `retroEndAge`). The world dims, a band of ink with neon edges and chasing bulbs opens from the
 * middle, the title stamps in with a glow, and each count rises in turn with the run's own numbers. Never "game over":
 * the title names what was banked. Reduced motion: the finished marquee, still. Display only.
 */
export function retroMarquee(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  title: string,
  stats: readonly RetroMarqueeStat[],
  age: number,
  look: RetroMarqueeLook,
): void {
  const still = reducedMotion();
  const t = still ? RETRO_PAYOFF_MS : Math.max(0, age);
  const ease = (v: number) => 1 - (1 - Math.min(1, Math.max(0, v))) ** 3;
  const floor = retroTextFloor();
  const blurOn = !look.noBlur && !arcadeReducedEffects();
  const titlePx = Math.max(floor + 4, Math.min(30, Math.floor((width - 40) / (title.length * 1.05))));
  const statPx = floor + 3;
  const rows = stats.length;
  const bandH = titlePx + 30 + rows * (statPx + 12);
  const cy = look.y ?? height / 2;
  const top = Math.round(cy - bandH / 2);
  const open = ease(t / 220);
  const halfW = Math.round(((width - 16) / 2) * open);
  const left = Math.round(width / 2 - halfW);
  const w = halfW * 2;

  ctx.save();
  // The world dims behind it.
  ctx.fillStyle = `rgba(4,2,12,${((look.dim ?? 0.55) * ease(t / 300)).toFixed(3)})`;
  ctx.fillRect(0, 0, width, height);

  if (w > 4) {
    // The band: ink, then a faint accent wash rising from its floor.
    ctx.fillStyle = MARQUEE_INK;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(left, top, w, bandH);
    // (Gradients are optional: a test canvas may have none.)
    const wash = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(0, top, 0, top + bandH) : null;
    if (wash) {
      wash.addColorStop(0, "rgba(0,0,0,0)");
      wash.addColorStop(1, look.accent);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = wash;
      ctx.fillRect(left, top, w, bandH);
    }

    // Neon edges with a glow.
    ctx.globalAlpha = 1;
    if (blurOn) {
      ctx.shadowColor = look.accent;
      ctx.shadowBlur = 14;
    } else {
      // A soft halo without blur: the edges drawn twice, wider and faint, then sharp.
      ctx.fillStyle = look.accent;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(left, top - 2, w, 7);
      ctx.fillRect(left, top + bandH - 5, w, 7);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = look.accent;
    ctx.fillRect(left, top, w, 3);
    ctx.fillRect(left, top + bandH - 3, w, 3);
    if (blurOn) ctx.shadowBlur = 0;

    // Chasing marquee bulbs along both edges (every third lit, stepping; still under reduced motion).
    const step = still ? 0 : Math.floor(t / BULB_STEP_MS);
    for (let x = left + 6, i = 0; x < left + w - 4; x += 10, i++) {
      const lit = (i + step) % 3 === 0;
      ctx.fillStyle = lit ? "#FFFFFF" : look.accent;
      ctx.globalAlpha = lit ? 1 : 0.45;
      ctx.fillRect(x, top - 5, 3, 3);
      ctx.fillRect(x, top + bandH + 2, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // The title stamps in (a little large, settling) with a glow.
  const titleAge = t - 160;
  if (titleAge > 0) {
    const pop = still ? 1 : 1 + 0.35 * (1 - ease(titleAge / 200));
    const ty = top + 14 + titlePx / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, titleAge / 120);
    ctx.translate(width / 2, ty);
    ctx.scale(pop, pop);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]] as const) retroText(ctx, title, dx, dy - titlePx / 2, titlePx, MARQUEE_INK, "center");
    retroText(ctx, title, 0, -titlePx / 2, titlePx, look.accent, "center", blurOn ? 8 : 0);
    ctx.restore();
    // A light sweep across the title once.
    const sweep = (titleAge - 200) / 500;
    if (!still && sweep > 0 && sweep < 1 && typeof ctx.createLinearGradient === "function") {
      const sx = left + w * sweep;
      const g = ctx.createLinearGradient(sx - 30, 0, sx + 30, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillRect(sx - 30, top + 8, 60, titlePx + 12);
      ctx.globalCompositeOperation = "source-over";
    }
  }

  // The counts, each rising in turn from the run's own numbers.
  stats.forEach((s, i) => {
    const sAge = t - 360 - i * 180;
    if (sAge <= 0) return;
    const y = top + titlePx + 26 + i * (statPx + 12);
    const v = still ? s.value : Math.round(s.value * ease(sAge / 650));
    const value = `${v}${s.suffix ?? ""}`;
    ctx.globalAlpha = Math.min(1, sAge / 120);
    retroText(ctx, s.label, width / 2 - 8, y, statPx, "#C9C2E6", "right");
    retroText(ctx, value, width / 2 + 8, y, statPx, "#FFFFFF", "left", blurOn ? 4 : 0);
  });
  ctx.restore();
}

/** The every-run finish's title (the Retro family's template; never "game over"). */
export const RETRO_RUN_BANKED = "RUN BANKED";

/**
 * Draws the every-run marquee once the run has ended (`ended`), on the payoff clock (`retroEndAge`, keyed by `key` and
 * `game`), `delayMs` after the end so the game's own end moment (a crash flash, the last note) reads first, and never
 * before the game's own last moment has ended (Joe's rule, 5 Dec 2026: a banner, a border flash or a crash's red flash
 * still on screen at the end plays in full first; arcadeFxMomentUntil). Answers whether it drew. Stage 12 F4; display
 * only.
 */
export function retroRunBanked(
  ctx: CanvasRenderingContext2D,
  key: object,
  game: string,
  ended: boolean,
  tick: number,
  width: number,
  height: number,
  stats: readonly RetroMarqueeStat[],
  look: RetroMarqueeLook & { title?: string; delayMs?: number },
): boolean {
  // A game whose own finish is registered plays that first; the marquee comes when its turn does (lib/roundEnd/run.ts).
  const turn = ended ? roundEndMarqueeAge(arcadeFxNow()) : undefined;
  if (turn === null) return false;
  const age = turn ?? retroEndAge(key, `${game}-banked`, ended, tick);
  if (age === null) return false;
  retroMarquee(ctx, width, height, look.title ?? RETRO_RUN_BANKED, stats, turn ?? age - retroFinishWait(game, age, look.delayMs ?? 0), look);
  return true;
}

/**
 * How long after the end (ms) a Retro finish starts: its own `delayMs`, or later while the game's own last moment is
 * still on screen (Joe's rule). Under reduced motion the payoff is drawn finished at once (retroEndAge), so no wait.
 */
export function retroFinishWait(game: string, age: number, delayMs = 0): number {
  if (reducedMotion()) return 0;
  const endAt = arcadeFxNow() - age;
  return Math.max(delayMs, arcadeFxMomentUntil(game) - endAt);
}

/**
 * How long a Retro stage holds its submit at the run's end: the payoff (RETRO_PAYOFF_MS) after whatever of the game's
 * own last moment is still to run (Joe's rule). Measured once, as the run ends.
 */
export function retroFinishHoldMs(game: string): number {
  const scene = !reducedMotion() && ["hover","breaker","pinball","snake","blockfall"].includes(game) ? WORLD_END_MS : 0;
  return RETRO_PAYOFF_MS + Math.max(scene, arcadeFxMomentUntil(game) - arcadeFxNow());
}
