/**
 * Whack-a-Target — an attention round built on the shared arcade engine.
 *
 * The whole run is a seeded schedule built at init: irregular rule flips
 * (3–5, periods ≥ 6 s, none in the last 5 s) and pops into the 4×4 holes with
 * a shrinking up-window (900 ms → 450 ms), at most three up at once and never
 * the same hole twice in a row. 10% of pops after 5 s are bombs. Taps only
 * shorten a pop, so the schedule is identical for every player and the replay.
 */

import {
  clampInt,
  inputRange,
  rngBelow,
  TICKS_PER_SECOND,
  type ArcadeGame,
  type ArcadeInputEvent,
  type CanvasSize,
  type InputRange,
} from "./engine";
import { bandCurve, bandMapTotal, bandPoints } from "./scoreBands";
import { ocExtraOf, withOvercharge, type OcWindow } from "./overcharge";

/* ============================== Constants ============================== */

export const WHACK_RUN_SECONDS = 60;
export const WHACK_RUN_TICKS = WHACK_RUN_SECONDS * TICKS_PER_SECOND;

/** A hole tap: kind 11, `a` = hole 0…15. */
export const WHACK_INPUT_TAP = 11;

export const WHACK_COLS = 4;
export const WHACK_HOLES = WHACK_COLS * WHACK_COLS;
/** Gap between holes in CSS pixels — the overlay grid uses the same value. */
export const WHACK_GAP_PX = 8;

export const WHACK_GOLD = 0;
export const WHACK_RED = 1;
export const WHACK_BOMB = 2;

/** Up-window: 54 ticks (900 ms) at the start shrinking to 36 (600 ms) at the end. */
export const WHACK_LIFE_START_TICKS = 54;
export const WHACK_LIFE_END_TICKS = 36;
/** Gap between pops: 42 ticks at the start ramping to 13 at the end, plus 0…5 jitter,
 *  so the final third regularly has two or three balls up together (cap 3). */
const POP_GAP_START = 42;
const POP_GAP_END = 13;
const POP_GAP_JITTER = 6;
const FIRST_POP_TICK = 30;
export const WHACK_MAX_UP = 3;
export const WHACK_BOMB_PERCENT = 10;
export const WHACK_NO_BOMB_TICKS = 5 * TICKS_PER_SECOND;
/** Flip schedule bounds. */
export const WHACK_MIN_FLIPS = 3;
export const WHACK_MAX_FLIPS = 5;
export const WHACK_MIN_PERIOD_TICKS = 6 * TICKS_PER_SECOND;
export const WHACK_NO_FLIP_TAIL_TICKS = 5 * TICKS_PER_SECOND;
/** No target of the current colour pops in the final second. */
export const WHACK_NO_TARGET_TAIL_TICKS = TICKS_PER_SECOND;
export const WHACK_HIT_POINTS = 135;
export const WHACK_WRONG_PENALTY = 3;
export const WHACK_BOMB_PENALTY = 5;
/** A tap on an empty hole. */
export const WHACK_EMPTY_PENALTY = 3;
export const WHACK_PERFECT_BONUS = 15;
const POP_IN_TICKS = 7;
const FALL_TICKS = 10;

export const WHACK_STATUS_UP = 0;
export const WHACK_STATUS_HIT = 1;
export const WHACK_STATUS_WRONG = 2;
export const WHACK_STATUS_WAITING = 3;
export const WHACK_STATUS_RETIRED = 4;

export const WHACK_INPUT_RANGES: readonly InputRange[] = [
  inputRange(WHACK_INPUT_TAP, [0, WHACK_HOLES - 1]),
];

/** Up-window for a pop starting on `tick`. */
export function whackLife(tick: number, level?: WhackLevel): number {
  const t = clampInt(tick, 0, WHACK_RUN_TICKS);
  const start = level?.lifeStart ?? WHACK_LIFE_START_TICKS;
  const end = level?.lifeEnd ?? WHACK_LIFE_END_TICKS;
  return start - Math.floor(((start - end) * t) / WHACK_RUN_TICKS);
}

/**
 * A level's schedule (the Speed overhaul, stage 3, 15 Nov 2026; levels/speedLevels.ts): how long a target stays up at
 * the start and the end (ticks), the most up at once, the rule flips' range and the hedgehogs' share. Stamped on the
 * puzzle as `bonkLevel`; absent, the schedule is today's exactly (every older round and Normal).
 */
export interface WhackLevel {
  lifeStart: number;
  lifeEnd: number;
  maxUp: number;
  flips: readonly [number, number];
  hedgehogPct: number;
  /** The gap between pops, in per cent of today's (smaller = busier; absent = 100). */
  gapPct?: number;
  /** D3 (22 Nov 2026, whackRev 5 level deals only): the lawn's burrows across and down (absent = WHACK_COLS, 4). */
  cols?: number;
  /**
   * D3 (whackRev 5 level deals only): the share of the targets, in per cent, that counts as hitting them all (the
   * hits part and its bonus read hits × 100 ÷ this, at most all); absent = every target (100).
   */
  hitsFullPct?: number;
}

/** A level's lawn (burrows across and down): its own `cols`, else today's 4. */
export function whackLevelCols(level?: WhackLevel | null): number {
  const c = level?.cols;
  return typeof c === "number" && Number.isInteger(c) && c >= 2 && c <= 8 ? c : WHACK_COLS;
}

/** Which colour to tap on a tick, given the seeded flip ticks (starts on gold). */
export function whackRule(flips: readonly number[], tick: number): number {
  let rule = WHACK_GOLD;
  for (const flip of flips) if (tick >= flip) rule ^= 1;
  return rule;
}

/* =============================== Schedule =============================== */

export interface WhackSchedule {
  flips: number[];
  /** Pop tick, hole, kind (gold/red/bomb) and up-window per pop. */
  at: number[];
  hole: number[];
  kind: number[];
  life: number[];
  /** Pops that are the correct colour when they appear (whackRev 8: pops that are the banner's colour for a while). */
  total: number;
  /** whackRev 8 only: the ticks each pop may be hit on, `from` up to (not at) `to`; both 0: never a target. */
  from?: number[];
  to?: number[];
}

function buildSchedule(seed: number, level?: WhackLevel, lawnHoles?: number): { rng: number; schedule: WhackSchedule } {
  let rng = seed | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const minFlips = level?.flips[0] ?? WHACK_MIN_FLIPS;
  const maxFlips = level?.flips[1] ?? WHACK_MAX_FLIPS;
  const flipCount = minFlips + draw(maxFlips - minFlips + 1);
  const lastFlip = WHACK_RUN_TICKS - WHACK_NO_FLIP_TAIL_TICKS;
  // A level with more flips (up to 9) spaces them at least 5 s apart (today's 6 s fits only 5 or fewer).
  const period = level ? Math.min(WHACK_MIN_PERIOD_TICKS, Math.floor(lastFlip / (flipCount + 1))) : WHACK_MIN_PERIOD_TICKS;
  const slack = lastFlip - period * flipCount;
  const offsets: number[] = [];
  for (let i = 0; i < flipCount; i++) offsets.push(draw(slack + 1));
  offsets.sort((a, b) => a - b);
  const flips = offsets.map((off, i) => period * (i + 1) + off);

  const at: number[] = [];
  const hole: number[] = [];
  const kind: number[] = [];
  const life: number[] = [];
  let total = 0;
  let tick = FIRST_POP_TICK;
  let prevHole = -1;
  while (tick < WHACK_RUN_TICKS) {
    const l = whackLife(tick, level);
    // A pop must not straddle a flip, so its role never changes while up.
    const crossing = flips.find((f) => tick < f && tick + l > f);
    if (crossing !== undefined) { tick = crossing; continue; }
    const busy = new Set<number>();
    for (let i = 0; i < at.length; i++) if (at[i]! + life[i]! > tick) busy.add(hole[i]!);
    if (busy.size >= (level?.maxUp ?? WHACK_MAX_UP)) { tick += 1; continue; }
    const free: number[] = [];
    const holes = lawnHoles ?? whackLevelCols(level) ** 2;
    for (let h = 0; h < holes; h++) if (!busy.has(h) && h !== prevHole) free.push(h);
    const h = free[draw(free.length)]!;
    const rule = whackRule(flips, tick);
    let k: number;
    if (tick >= WHACK_NO_BOMB_TICKS && draw(100) < (level?.hedgehogPct ?? WHACK_BOMB_PERCENT)) k = WHACK_BOMB;
    else k = draw(100) < 65 ? rule : rule ^ 1;
    if (k === rule && tick >= WHACK_RUN_TICKS - WHACK_NO_TARGET_TAIL_TICKS) k = rule ^ 1;
    if (k === rule) total += 1;
    at.push(tick); hole.push(h); kind.push(k); life.push(l);
    prevHole = h;
    const progress = Math.floor(((POP_GAP_START - POP_GAP_END) * tick) / WHACK_RUN_TICKS);
    const gap = POP_GAP_START - progress + draw(POP_GAP_JITTER);
    tick += level?.gapPct !== undefined ? Math.max(1, Math.floor((gap * level.gapPct) / 100)) : gap;
  }
  return { rng, schedule: { flips, at, hole, kind, life, total } };
}

/* ================================ State ================================ */

export interface WhackState {
  /** whackRev 1 only (scoring targets): 1 = the score is lifted through WHACK_TARGET_LIFT. Absent on older rounds. */
  tgt?: number;
  /** whackRev 2 only (score bands): 1 = the raw score mapped through WHACK_BANDS_MAP. Absent on older rounds. */
  sb?: number;
  /** whackRev 3 only (depth to 200): the gold combo and the diamonds (WhackDepth). Absent on older rounds. */
  dp?: WhackDepth;
  /** whackRev 5 only (D3, 22 Nov 2026): 1 = the combo's wider quick window (whackComboQuickWide). Absent before. */
  qw?: number;
  /** whackRev 5 level deals only (D3): the lawn's burrows across and down; absent = WHACK_COLS. */
  cols?: number;
  /** whackRev 7 (the Speed redesign): the lawn's burrows down where they differ from across (absent: a square lawn). */
  rows?: number;
  /** whackRev 5 level deals only (D3): WhackLevel.hitsFullPct; absent = 100. */
  hf?: number;
  tick: number;
  rng: number;
  schedule: WhackSchedule;
  status: number[];
  /** Tick each pop was resolved (0 while unresolved). */
  doneTick: number[];
  hits: number;
  /** Taps on the wrong-colour ball. */
  wrong: number;
  /** Taps on bombs. */
  bombs: number;
  /** Taps that hit no ball. */
  empty: number;
  taps: number;
  /** Pops released so far. */
  next: number;
  /** whackRev 6 (Overcharge, stage 12 O4): the run's seeded window and the targets it added once more (overcharge.ts). */
  oc?: OcWindow;
  ocExtra?: number;
  /** whackRev 8 only (the agreed gameplay): right hits in a row now and at best (feedback alone) and the quickness units. */
  ag?: { streak: number; best: number; quick: number; hitsFullPct: number };
}

function init(seed: number, level?: WhackLevel, lawnHoles?: number): WhackState {
  const built = buildSchedule(seed, level, lawnHoles);
  const n = built.schedule.at.length;
  return {
    tick: 0,
    rng: built.rng,
    schedule: built.schedule,
    status: new Array(n).fill(WHACK_STATUS_WAITING),
    doneTick: new Array(n).fill(0),
    hits: 0,
    wrong: 0,
    bombs: 0,
    empty: 0,
    taps: 0,
    next: 0,
  };
}

function isOver(state: WhackState): boolean {
  return state.tick >= WHACK_RUN_TICKS;
}

/** A run's lawn: burrows across (and down), and every burrow. */
export function whackColsOf(state: Pick<WhackState, "cols">): number {
  return state.cols ?? WHACK_COLS;
}
export function whackHolesOf(state: Pick<WhackState, "cols" | "rows">): number {
  const c = whackColsOf(state);
  return c * (state.rows ?? c);
}
/** A run's burrows down (whackRev 7's lawns; before it the lawn is square). */
export function whackRowsOf(state: Pick<WhackState, "cols" | "rows">): number {
  return state.rows ?? whackColsOf(state);
}

/** The pop standing in a hole, or -1. */
export function whackPopAt(state: WhackState, hole: number): number {
  for (let i = 0; i < state.next; i++) {
    if (state.status[i] === WHACK_STATUS_UP && state.schedule.hole[i] === hole) return i;
  }
  return -1;
}

function step(state: WhackState, input: ArcadeInputEvent | null): WhackState {
  if (isOver(state)) return state;
  if (state.ag) return stepAgreed(state, input);
  const tick = state.tick + 1;
  const s = state.schedule;
  const status = [...state.status];
  const doneTick = [...state.doneTick];
  let { hits, wrong, bombs, empty, taps, next } = state;
  // Retire expired pops, then release pops due this tick.
  for (let i = 0; i < next; i++) {
    if (status[i] === WHACK_STATUS_UP && tick >= s.at[i]! + s.life[i]!) {
      status[i] = WHACK_STATUS_RETIRED;
      doneTick[i] = tick;
    }
  }
  while (next < s.at.length && s.at[next]! <= tick) {
    status[next] = WHACK_STATUS_UP;
    next += 1;
  }
  // whackRev 3: diamonds rise and sink on their own schedule, in holes no pop uses meanwhile.
  const dp = state.dp ? stepDiamonds(state.dp, tick) : undefined;
  if (input && input.k === WHACK_INPUT_TAP) {
    const h = clampInt(input.a, 0, whackHolesOf(state) - 1);
    taps += 1;
    let struck = false;
    let outcome = 0;
    let risenAt = tick;
    for (let i = 0; i < next; i++) {
      if (status[i] !== WHACK_STATUS_UP || s.hole[i] !== h) continue;
      if (s.kind[i] === whackRule(s.flips, s.at[i]!)) { status[i] = WHACK_STATUS_HIT; hits += 1; outcome = 1; risenAt = s.at[i]!; }
      else if (s.kind[i] === WHACK_BOMB) { status[i] = WHACK_STATUS_WRONG; bombs += 1; outcome = -1; }
      else { status[i] = WHACK_STATUS_WRONG; wrong += 1; outcome = -1; }
      doneTick[i] = tick;
      struck = true;
      break;
    }
    if (dp && !struck) {
      const d = diamondUpAt(dp, h);
      if (d >= 0) {
        dp.status[d] = WHACK_STATUS_HIT;
        dp.done[d] = tick;
        dp.hits += 1;
        struck = true;
      }
    }
    if (!struck) { empty += 1; outcome = -1; }
    if (dp) {
      // The gold combo: each right hit adds to the run; a wrong colour, a hedgehog or an empty hole ends it.
      if (outcome > 0) {
        dp.combo += 1;
        // Each hit's pips are weighted by how quickly it landed after the target rose (whackComboQuick).
        dp.pips += (whackComboMultiplier(dp.combo) - 1) * (state.qw ? whackComboQuickWide : whackComboQuick)(tick - risenAt);
        if (dp.combo > dp.best) dp.best = dp.combo;
      } else if (outcome < 0) dp.combo = 0;
    }
  }
  return { ...state, tick, status, doneTick, hits, wrong, bombs, empty, taps, next, ...(dp ? { dp } : {}) };
}

/** round(135 × hits ÷ total) − 3 per wrong-colour tap − 5 per bomb − 3 per empty tap; +15 if every target hit; clamp 0…150. */
export function whackScore(hits: number, wrong: number, total: number, empty = 0, bombs = 0): number {
  if (total <= 0) return 0;
  const base = Math.floor((2 * WHACK_HIT_POINTS * hits + total) / (2 * total));
  const bonus = hits >= total ? WHACK_PERFECT_BONUS : 0;
  return clampInt(base - wrong * WHACK_WRONG_PENALTY - bombs * WHACK_BOMB_PENALTY - empty * WHACK_EMPTY_PENALTY + bonus, 0, 150);
}

function score(state: WhackState): number {
  if (state.ag) return whackAgreedScore(state).score;
  const raw = whackScore(state.hits, state.wrong, state.schedule.total, state.empty, state.bombs);
  if (state.dp) return whackDepthScore(state).score;
  if (state.sb) return bandMapTotal(WHACK_BANDS_MAP, raw);
  return state.tgt ? whackLift(raw) : raw;
}

/**
 * whackRev 1 (scoring targets, 18 Oct 2026, docs/scoring-targets.md): the same
 * play and the same hit share and costs, then the result lifted so the simulated
 * players' 62 / 102 / 118 / 133 (average / good / great / near-perfect) land
 * about 100 / 120 / 135 / 145; 0 stays 0 and 150 stays 150.
 */
export const WHACK_REV_TARGET = 1;
export const WHACK_TARGET_LIFT = bandCurve([0, 62, 102, 118, 133, 150], [0, 100, 120, 135, 145, 150]);
export function whackLift(raw: number): number {
  return clampInt(bandPoints(WHACK_TARGET_LIFT, raw), 0, 150);
}

/* ============================= Checkpoints ============================= */

export const WHACK_CHECKPOINT_INTERVAL = 300;

export interface WhackCheckpointState {
  tick: number;
  hits: number;
  wrong: number;
  bombs: number;
  empty: number;
  taps: number;
  next: number;
  statusHash: number;
}

export interface WhackCheckpoint extends WhackCheckpointState {
  checksum: number;
}

export function whackCheckpointState(state: WhackState): WhackCheckpointState {
  let statusHash = 0;
  for (let i = 0; i < state.status.length; i++) {
    statusHash = (Math.imul(statusHash, 31) + state.status[i]! * 7 + state.doneTick[i]!) | 0;
  }
  return {
    tick: state.tick,
    hits: state.hits,
    wrong: state.wrong,
    bombs: state.bombs,
    empty: state.empty,
    taps: state.taps,
    next: state.next,
    statusHash,
  };
}

export function whackCheckpoint(state: WhackState): WhackCheckpoint {
  const snapshot = whackCheckpointState(state);
  let checksum = 0x811c9dc5;
  // whackRev 3: the combo and the diamonds, last (they are in no encoded field).
  // whackRev 6 (Overcharge, stage 12 O4): the window and its extra, last (earlier states never carry `oc`).
  for (const value of [...Object.values(snapshot), ...(state.dp ? whackDepthChecksumValues(state.dp) : []), ...(state.oc ? [state.oc.from, state.ocExtra ?? 0] : []), ...(state.ag ? [state.ag.streak, state.ag.best, state.ag.quick] : [])]) {
    checksum ^= value | 0;
    checksum = Math.imul(checksum, 0x01000193) >>> 0;
  }
  return { ...snapshot, checksum };
}

/* =============================== Drawing =============================== */

export const WHACK_BG = "#0B0B0F";
export const WHACK_HOLE = "#1B1B24";
export const WHACK_GOLD_HEX = "#F5B82E";
export const WHACK_RED_HEX = "#E0503C";
const WHACK_BOMB_HEX = "#2A2A33";

function drawDisc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  kind: number,
): void {
  ctx.fillStyle = kind === WHACK_GOLD ? WHACK_GOLD_HEX : kind === WHACK_RED ? WHACK_RED_HEX : WHACK_BOMB_HEX;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  if (kind === WHACK_BOMB) {
    ctx.strokeStyle = "#F2F2F2";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.5, cy - r * 0.7);
    ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.2, cx + r * 1.1, cy - r * 0.9);
    ctx.stroke();
    ctx.fillStyle = WHACK_RED_HEX;
    ctx.font = `bold ${Math.round(r)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✕", cx, cy);
    return;
  }
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** Draws the 4×4 board filling the canvas; the overlay grid shares the geometry. */
function draw(ctx: CanvasRenderingContext2D, state: WhackState, size: CanvasSize): void {
  const gap = WHACK_GAP_PX;
  const cellW = (size.width - gap * (WHACK_COLS - 1)) / WHACK_COLS;
  const cellH = (size.height - gap * (WHACK_COLS - 1)) / WHACK_COLS;
  const cell = Math.min(cellW, cellH);
  ctx.save();
  ctx.clearRect(0, 0, size.width, size.height);
  const origin = (h: number) => ({
    x: (h % WHACK_COLS) * (cellW + gap),
    y: Math.floor(h / WHACK_COLS) * (cellH + gap),
  });

  const flashWrong = new Set<number>();
  for (let i = 0; i < state.status.length; i++) {
    if (state.status[i] === WHACK_STATUS_WRONG && state.tick - state.doneTick[i]! < 12) {
      flashWrong.add(state.schedule.hole[i]!);
    }
  }

  for (let h = 0; h < WHACK_HOLES; h++) {
    const { x, y } = origin(h);
    ctx.fillStyle = flashWrong.has(h) ? "rgba(224,80,60,0.45)" : WHACK_HOLE;
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, Math.min(14, cell * 0.18));
    ctx.fill();
  }

  const { kind, hole, at: spawn } = state.schedule;
  const tick = state.tick;
  const r = cell * 0.3;
  for (let i = 0; i < state.next; i++) {
    if (spawn[i]! > tick) continue;
    if (state.status[i] === WHACK_STATUS_RETIRED && tick - state.doneTick[i]! >= FALL_TICKS) continue;
    const { x, y } = origin(hole[i]!);
    const cx = x + cellW / 2;
    const cy = y + cellH / 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, Math.min(14, cell * 0.18));
    ctx.clip();
    if (state.status[i] === WHACK_STATUS_UP) {
      const grow = Math.min(1, (tick - spawn[i]! + 1) / POP_IN_TICKS);
      drawDisc(ctx, cx, cy + (1 - grow) * cellH * 0.35, r * (0.4 + 0.6 * grow), kind[i]!);
    } else if (state.status[i] === WHACK_STATUS_RETIRED) {
      const fall = (tick - state.doneTick[i]!) / FALL_TICKS;
      ctx.globalAlpha = 1 - fall;
      drawDisc(ctx, cx, cy + fall * cellH * 0.5, r * (1 - 0.3 * fall), kind[i]!);
    } else if (state.status[i] === WHACK_STATUS_HIT) {
      const age = tick - state.doneTick[i]!;
      if (age < 10) {
        ctx.globalAlpha = 1 - age / 10;
        ctx.strokeStyle = WHACK_GOLD_HEX;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r * (1 + age * 0.08), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

export const whackGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = {
  key: "whack",
  runTicks: WHACK_RUN_TICKS,
  init,
  step,
  isOver,
  score,
  draw,
  inputRanges: WHACK_INPUT_RANGES,
};

/** whackRev 1: the same game, its score lifted (WHACK_TARGET_LIFT). */
export const whackTargetGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = { ...whackGame, init: (seed) => ({ ...init(seed), tgt: 1 }) };

/** The game for a stored whackRev (absent = the original score), and a level's schedule (whackRev 4 rounds only). */
export function whackGameFor(rev?: number | null, level?: WhackLevel | null): ArcadeGame<WhackState, ArcadeInputEvent | null> {
  if (rev === WHACK_REV_AGREED) return whackAgreedGame(level ?? null);
  if (rev === WHACK_REV_LAWN) return whackLawnGame(level ?? null);
  if (rev === WHACK_REV_OC) return whackOcGame(level ?? null);
  if (rev === WHACK_REV_QUICK) return level ? whackLevelGame(level, true) : whackQuickGame;
  if (rev === WHACK_REV_NOTES && level) return whackLevelGame(level);
  if (rev === WHACK_REV_NOTES) return whackNotesGame;
  if (rev === WHACK_REV_DEPTH) return whackDepthGame;
  if (rev === WHACK_REV_BANDS) return whackBandsGame;
  return rev === WHACK_REV_TARGET ? whackTargetGame : whackGame;
}

/* ================= Score bands (whackRev 2, 19 Oct 2026) ================= */

/**
 * whackRev 2 (score bands, docs/scoring-targets.md): the same play, hit share and costs as before, the raw score
 * (before whackRev 1's lift) mapped so the simulated players' 62 / 102 / 118 / 133 (average / good / great /
 * near-perfect) land about 70 / 100 / 120 / 140; 0 stays 0 and only a perfect 150 is 150.
 */
export const WHACK_REV_BANDS = 2;
export const WHACK_BANDS_MAP = bandCurve([0, 62, 102, 118, 133, 150], [0, 70, 100, 120, 140, 150]);
export const whackBandsGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = { ...whackGame, init: (seed) => ({ ...init(seed), sb: 1 }) };

/* ================= Depth to 200 (whackRev 3, 25 Oct 2026) ================= */

/**
 * whackRev 3 (docs/depth/d3-speed-attention.md): whackRev 2 play, schedule and score (0–150, the base), plus two
 * features that are the only way past 150 (round maximum 200, roundMax.ts):
 *
 *   - the gold combo: right hits in a row, with no wrong-colour, hedgehog or empty-hole tap between them (a target
 *     left to sink does not break it), raise a multiplier, ×1 for hits 1–5, ×2 from the 6th, ×3 from the 11th, ×4
 *     from the 16th; each hit adds (multiplier − 1) combo pips weighted by its quickness (whackComboQuick: full up to
 *     150 ms after the target rose, none from about 267 ms), and the combo part rises evenly to WHACK_COMBO_POINTS at
 *     WHACK_COMBO_FULL_PCT of the pips of one unbroken, full-quickness run through every target (elite pace);
 *   - the diamond: WHACK_DIAMONDS times a run a diamond rises for WHACK_DIAMOND_LIFE_TICKS (300 ms) in a burrow no
 *     target uses meanwhile; a tap on it is worth WHACK_DIAMOND_POINTS and is never a mistake.
 *
 * The diamond schedule is drawn after the pop schedule from the same seeded stream (rng carried in the state), so
 * the base schedule is whackRev 2's exactly. 200 needs a perfect base, an unbroken combo at elite pace and both
 * diamonds.
 */
export const WHACK_REV_DEPTH = 3;
export const WHACK_COMBO_POINTS = 44;
/**
 * The share of a perfect run's pips (every target, unbroken, at full quickness) that earns the whole combo part,
 * in per cent: an unbroken run at elite pace (tuned 26 Oct 2026); the part rises evenly to it.
 */
export const WHACK_COMBO_FULL_PCT = 52;
export const WHACK_DIAMONDS = 2;
export const WHACK_DIAMOND_POINTS = 3;
export const WHACK_DIAMOND_LIFE_TICKS = 18;
/**
 * whackRev 4 (27 Oct 2026, Joe's phone notes; src/lib/duel/phoneNotes.ts): whackRev 3 exactly, but each diamond
 * stays up for WHACK_DIAMOND_LIFE_TICKS_NOTES (450 ms) instead of 300 ms; its burrow is kept free for that long.
 */
export const WHACK_REV_NOTES = 4;
export const WHACK_DIAMOND_LIFE_TICKS_NOTES = 27;
/** Each diamond rises in its own window of the run (ticks). */
export const WHACK_DIAMOND_WINDOWS: readonly (readonly [number, number])[] = [[12 * TICKS_PER_SECOND, 28 * TICKS_PER_SECOND], [34 * TICKS_PER_SECOND, 52 * TICKS_PER_SECOND]];
/** Hits in a row per multiplier step, and the top multiplier. */
export const WHACK_COMBO_STEP = 5;
export const WHACK_COMBO_TOP = 4;

export interface WhackDepth {
  /** Right hits in a row now, the best run, and the combo pips earned. */
  combo: number;
  best: number;
  pips: number;
  /** Diamond schedule (rise tick, hole) and progress. */
  at: number[];
  hole: number[];
  status: number[];
  done: number[];
  hits: number;
  /** whackRev 4: each diamond's life in ticks (absent = WHACK_DIAMOND_LIFE_TICKS, whackRev 3). */
  life?: number;
}

/** A diamond's life in ticks for this run's state (whackRev 3 or 4). */
export function whackDiamondLife(dp: Pick<WhackDepth, "life">): number {
  return dp.life ?? WHACK_DIAMOND_LIFE_TICKS;
}

/** The multiplier for the `combo`-th right hit in a row (1-based). */
export function whackComboMultiplier(combo: number): number {
  if (combo <= 0) return 1;
  return Math.min(WHACK_COMBO_TOP, 1 + Math.floor((combo - 1) / WHACK_COMBO_STEP));
}

/**
 * A combo hit's quickness weight, 0–WHACK_QUICK_STEPS, from the ticks between the target rising and the hit: the
 * full weight up to WHACK_QUICK_FULL_TICKS (elite pace), falling evenly to 0 at WHACK_QUICK_ZERO_TICKS, so the
 * combo's full value needs an unbroken run at elite pace (tuned 26 Oct 2026, before whackRev 3 went live).
 */
export const WHACK_QUICK_STEPS = 8;
export const WHACK_QUICK_FULL_TICKS = 9;
export const WHACK_QUICK_ZERO_TICKS = 16;
export function whackComboQuick(delayTicks: number): number {
  if (delayTicks <= WHACK_QUICK_FULL_TICKS) return WHACK_QUICK_STEPS;
  if (delayTicks >= WHACK_QUICK_ZERO_TICKS) return 0;
  return Math.floor((WHACK_QUICK_STEPS * (WHACK_QUICK_ZERO_TICKS - delayTicks)) / (WHACK_QUICK_ZERO_TICKS - WHACK_QUICK_FULL_TICKS));
}

/** Combo pips of one unbroken run through `total` targets, every hit at full quickness. */
export function whackComboMaxPips(total: number): number {
  let pips = 0;
  for (let n = 1; n <= total; n++) pips += (whackComboMultiplier(n) - 1) * WHACK_QUICK_STEPS;
  return pips;
}

function buildDiamonds(rngStart: number, schedule: WhackSchedule, life = WHACK_DIAMOND_LIFE_TICKS, holes = WHACK_HOLES): { rng: number; at: number[]; hole: number[] } {
  let rng = rngStart | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const at: number[] = [];
  const hole: number[] = [];
  for (const [lo, hi] of WHACK_DIAMOND_WINDOWS) {
    let tick = lo + draw(hi - lo);
    for (let tries = 0; tries < hi - lo; tries++, tick = tick + 1 >= hi ? lo : tick + 1) {
      // Burrows with no target up at any moment of the diamond's life (and a beat either side).
      const busy = new Set<number>();
      for (let i = 0; i < schedule.at.length; i++) {
        const from = schedule.at[i]!;
        const to = from + schedule.life[i]! + 12;
        if (from <= tick + life + 6 && to >= tick) busy.add(schedule.hole[i]!);
      }
      const free: number[] = [];
      for (let h = 0; h < holes; h++) if (!busy.has(h)) free.push(h);
      if (free.length === 0) continue;
      at.push(tick);
      hole.push(free[draw(free.length)]!);
      break;
    }
  }
  return { rng, at, hole };
}

function initDepthWith(seed: number, life?: number, level?: WhackLevel, lawn?: WhackLawn): WhackState {
  const base = init(seed, level, lawn ? lawn.cols * lawn.rows : undefined);
  const cols = lawn ? lawn.cols : whackLevelCols(level);
  const d = buildDiamonds(base.rng, base.schedule, life, lawn ? lawn.cols * lawn.rows : cols * cols);
  return {
    ...base,
    // D3's lawns (whackRev 5 level deals with `cols`): the state says its lawn; today's 4 × 4 carries nothing.
    // whackRev 7: every lawn is said, across and down.
    ...(lawn ? { cols: lawn.cols, rows: lawn.rows } : level?.cols !== undefined ? { cols } : {}),
    ...(level?.hitsFullPct !== undefined && level.hitsFullPct > 0 && level.hitsFullPct < 100 ? { hf: level.hitsFullPct } : {}),
    rng: d.rng,
    sb: 1,
    dp: {
      combo: 0, best: 0, pips: 0, at: d.at, hole: d.hole, status: d.at.map(() => WHACK_STATUS_WAITING), done: d.at.map(() => 0), hits: 0,
      ...(life !== undefined ? { life } : {}),
    },
  };
}

function initDepth(seed: number): WhackState {
  return initDepthWith(seed);
}

function stepDiamonds(dp: WhackDepth, tick: number): WhackDepth {
  const status = [...dp.status];
  const done = [...dp.done];
  for (let i = 0; i < dp.at.length; i++) {
    if (status[i] === WHACK_STATUS_UP && tick >= dp.at[i]! + whackDiamondLife(dp)) { status[i] = WHACK_STATUS_RETIRED; done[i] = tick; }
    else if (status[i] === WHACK_STATUS_WAITING && tick >= dp.at[i]!) status[i] = WHACK_STATUS_UP;
  }
  return { ...dp, status, done };
}

/** The diamond standing in a hole, or -1. */
export function diamondUpAt(dp: WhackDepth, hole: number): number {
  for (let i = 0; i < dp.at.length; i++) if (dp.status[i] === WHACK_STATUS_UP && dp.hole[i] === hole) return i;
  return -1;
}

export interface WhackDepthScore {
  base: number;
  combo: number;
  diamonds: number;
  score: number;
}

/** whackRev 3's score: the whackRev 2 base, the combo part and the diamonds, 0–200. */
/** The hits a run's score counts: a D3 level's share of the targets counts as all of them (WhackLevel.hitsFullPct). */
export function whackCountedHits(state: Pick<WhackState, "hits" | "hf" | "schedule">): number {
  if (!state.hf) return state.hits;
  return Math.min(state.schedule.total, Math.floor((state.hits * 100) / state.hf));
}

export function whackDepthScore(state: WhackState): WhackDepthScore {
  // whackRev 6 (Overcharge): the targets bonked in the window count once more towards the hits (capped at all of them).
  const counted = state.oc ? Math.min(state.schedule.total, whackCountedHits(state) + ocExtraOf(state)) : whackCountedHits(state);
  const raw = whackScore(counted, state.wrong, state.schedule.total, state.empty, state.bombs);
  const base = bandMapTotal(WHACK_BANDS_MAP, raw);
  const dp = state.dp;
  if (!dp) return { base, combo: 0, diamonds: 0, score: base };
  // A D3 level's hits share: the combo's full run is over that share of the targets too.
  const maxPips = whackComboMaxPips(state.hf ? Math.ceil((state.schedule.total * state.hf) / 100) : state.schedule.total);
  const pips = Math.min(dp.pips, maxPips);
  const combo = maxPips > 0 ? Math.min(WHACK_COMBO_POINTS, Math.floor((WHACK_COMBO_POINTS * 100 * pips) / (maxPips * WHACK_COMBO_FULL_PCT))) : 0;
  const diamonds = WHACK_DIAMOND_POINTS * dp.hits;
  return { base, combo, diamonds, score: clampInt(base + combo + diamonds, 0, 200) };
}

function whackDepthChecksumValues(dp: WhackDepth): number[] {
  let h = 0;
  for (let i = 0; i < dp.status.length; i++) h = (Math.imul(h, 31) + dp.status[i]! * 7 + dp.done[i]!) | 0;
  return [dp.combo, dp.best, dp.pips, dp.hits, h];
}

export const whackDepthGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = { ...whackGame, init: initDepth };
/** whackRev 4: whackRev 3 with the longer diamond. */
export const whackNotesGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = { ...whackGame, init: (seed) => initDepthWith(seed, WHACK_DIAMOND_LIFE_TICKS_NOTES) };

/* ============ The wider quick window (whackRev 5, D3, 22 Nov 2026) ============ */

/**
 * whackRev 5 (the polish plan's D3, plan section 8.2: "the quick window widened so a player reacting in 0.25 s and
 * moving in 0.15 s can fill the combo part"): whackRev 4's play, schedule, diamonds and every other number, except the
 * combo hit's quickness weight: full up to WHACK_QUICK_WIDE_FULL_TICKS (0.4 s: 0.25 s to react and 0.15 s to move)
 * after the target rose, falling evenly to none at WHACK_QUICK_WIDE_ZERO_TICKS (0.6 s), where whackRev 3 and 4 asked
 * for 0.15 s and none from about 0.27 s (a player at the human limits topped out at 156). The weight keeps
 * WHACK_QUICK_STEPS steps, so the combo part's maximum is unchanged; the state adds `qw: 1`.
 *
 * Joe, 22 Nov 2026 (D3's Bonk, option A): whackRev 5 also counts WHACK_V5_HITS_FULL_PCT (97 %) of the targets as hitting
 * them all (the hits part's 15 and the combo's full run; the state's `hf`), where a single target missed at the human
 * limits used to keep a run from 200. A level may set its own share (WhackLevel.hitsFullPct).
 */
export const WHACK_REV_QUICK = 5;
export const WHACK_V5_HITS_FULL_PCT = 97;
export const WHACK_QUICK_WIDE_FULL_TICKS = 24;
export const WHACK_QUICK_WIDE_ZERO_TICKS = 36;
export function whackComboQuickWide(delayTicks: number): number {
  if (delayTicks <= WHACK_QUICK_WIDE_FULL_TICKS) return WHACK_QUICK_STEPS;
  if (delayTicks >= WHACK_QUICK_WIDE_ZERO_TICKS) return 0;
  return Math.floor((WHACK_QUICK_STEPS * (WHACK_QUICK_WIDE_ZERO_TICKS - delayTicks)) / (WHACK_QUICK_WIDE_ZERO_TICKS - WHACK_QUICK_WIDE_FULL_TICKS));
}
/** whackRev 5: whackRev 4 with the wider quick window. */
export const whackQuickGame: ArcadeGame<WhackState, ArcadeInputEvent | null> = { ...whackGame, init: (seed) => ({ ...initDepthWith(seed, WHACK_DIAMOND_LIFE_TICKS_NOTES), qw: 1, hf: WHACK_V5_HITS_FULL_PCT }) };

const levelGames = new Map<string, ArcadeGame<WhackState, ArcadeInputEvent | null>>();
/**
 * whackRev 4 (or 5, `wide`) at a level: the same game, its schedule built from the level's settings (the puzzle's
 * `bonkLevel`).
 */
function whackLevelGame(level: WhackLevel, wide = false): ArcadeGame<WhackState, ArcadeInputEvent | null> {
  const key = `${wide ? "w:" : ""}${level.cols ?? ""}:${level.lifeStart}:${level.lifeEnd}:${level.maxUp}:${level.flips[0]}:${level.flips[1]}:${level.hedgehogPct}:${level.gapPct ?? 100}:${level.hitsFullPct ?? ""}`;
  let game = levelGames.get(key);
  if (!game) {
    const holes = whackLevelCols(level) ** 2;
    game = {
      ...whackNotesGame,
      // whackRev 5 levels: the level's own hits share, else WHACK_V5_HITS_FULL_PCT (option A).
      init: (seed) => {
        const state = initDepthWith(seed, WHACK_DIAMOND_LIFE_TICKS_NOTES, level);
        if (!wide) return state;
        const hf = level.hitsFullPct ?? WHACK_V5_HITS_FULL_PCT;
        const { hf: _, ...rest } = state;
        return { ...rest, qw: 1, ...(hf > 0 && hf < 100 ? { hf } : {}) };
      },
      // D3's lawns: a tap names any of the lawn's burrows (today's 16 otherwise).
      ...(holes !== WHACK_HOLES ? { inputRanges: [inputRange(WHACK_INPUT_TAP, [0, holes - 1])] } : {}),
    };
    levelGames.set(key, game);
  }
  return game;
}

/* ================= Overcharge (whackRev 6, stage 12 O4, 4 Dec 2026) ================= */

/**
 * whackRev 6 (docs/stage12/overcharge-pull-bonk.md, stage 12 O4): rooms deal it at every level; whackRev 5's play, schedule,
 * diamonds and parts exactly, with one seeded 8 s window (overcharge.ts, from the room seed) in which every target bonked
 * counts twice towards the hits (the base part; capped at all the targets). The combo and the diamonds are unchanged.
 * States add `oc` and `ocExtra`, folded into the checksum last.
 */
export const WHACK_REV_OC = 6;

const whackOcGames = new Map<string, ArcadeGame<WhackState, ArcadeInputEvent | null>>();
/** whackRev 6's game: whackRev 5's (Normal or the level's) with the seed's window; the core units are the targets bonked. */
export function whackOcGame(level: WhackLevel | null): ArcadeGame<WhackState, ArcadeInputEvent | null> {
  const key = level ? JSON.stringify(level) : "normal";
  let game = whackOcGames.get(key);
  if (!game) whackOcGames.set(key, (game = withOvercharge(whackGameFor(WHACK_REV_QUICK, level), (s) => s.hits)));
  return game;
}

/** The words for the targets an Overcharge window added (empty with no window). */
export function whackOcText(state: { oc?: OcWindow; ocExtra?: number }): string {
  return state.oc ? ` (${ocExtraOf(state)} more in Overcharge)` : "";
}

/* ================= The gallery's lawns (whackRev 7, the Speed redesign, 14 Dec 2026) ================= */

/**
 * whackRev 7 (Joe's Speed gallery #718, agreed 14 Dec 2026): whackRev 6's game (its schedule rules, diamonds, combo,
 * Overcharge window and parts) on a portrait lawn, fewer burrows across than down, so each is bigger on a phone: Easy
 * 3 × 3, Normal 3 across × 4 down, Hard 4 × 5, Expert 5 × 6 (whackRev 6: 3 × 3, 4 × 4, 5 × 5, 6 × 6). The lawn comes from
 * the stamp and the level's `cols` (WHACK_V7_LAWNS), so every caller of whackGameFor(rev, level) plays it unchanged.
 */
export const WHACK_REV_LAWN = 7;
export interface WhackLawn {
  cols: number;
  rows: number;
}
/** whackRev 7's lawn for a level, keyed by the level's own `cols` (absent: Normal). */
export const WHACK_V7_LAWNS: Readonly<Record<string, WhackLawn>> = {
  normal: { cols: 3, rows: 4 },
  "3": { cols: 3, rows: 3 },
  "5": { cols: 4, rows: 5 },
  "6": { cols: 5, rows: 6 },
};
/** The lawn a stored round plays on: whackRev 7's table, else the square lawn of its level (or Normal's 4 × 4). */
export function whackLawnFor(rev: number | null | undefined, level?: WhackLevel | null): WhackLawn {
  if (rev === WHACK_REV_LAWN || rev === WHACK_REV_AGREED) return WHACK_V7_LAWNS[level?.cols !== undefined ? String(level.cols) : "normal"] ?? WHACK_V7_LAWNS["normal"]!;
  const c = whackLevelCols(level);
  return { cols: c, rows: c };
}
const whackLawnGames = new Map<string, ArcadeGame<WhackState, ArcadeInputEvent | null>>();
/** whackRev 7's game: whackRev 6 (Normal or the level's) on the level's lawn. */
export function whackLawnGame(level: WhackLevel | null): ArcadeGame<WhackState, ArcadeInputEvent | null> {
  const key = level ? JSON.stringify(level) : "normal";
  let game = whackLawnGames.get(key);
  if (!game) {
    const lawn = whackLawnFor(WHACK_REV_LAWN, level);
    const holes = lawn.cols * lawn.rows;
    const base: ArcadeGame<WhackState, ArcadeInputEvent | null> = {
      ...whackNotesGame,
      init: (seed) => {
        const state = initDepthWith(seed, WHACK_DIAMOND_LIFE_TICKS_NOTES, level ?? undefined, lawn);
        const hf = level ? (level.hitsFullPct ?? WHACK_V5_HITS_FULL_PCT) : WHACK_V5_HITS_FULL_PCT;
        const { hf: _, ...rest } = state;
        return { ...rest, qw: 1, ...(hf > 0 && hf < 100 ? { hf } : {}) };
      },
      inputRanges: [inputRange(WHACK_INPUT_TAP, [0, holes - 1])],
    };
    game = withOvercharge(base, (st) => st.hits);
    whackLawnGames.set(key, game);
  }
  return game;
}

/* ================= The agreed gameplay (whackRev 8, 22 Dec 2026) ================= */

/**
 * whackRev 8 (docs/gameplay/games/whack.md): whackRev 7's lawns, pace and levels, with no diamonds, combo points or
 * Overcharge. The next hat colour is announced with a countdown; from Normal up a gopher may stay up across the switch
 * and is judged against the banner at the moment of the tap. 180 for targets hit and 20 for quick hits, less the
 * mistakes. The schedule is still built whole from the seed, so it is the same for everyone.
 */
export const WHACK_REV_AGREED = 8;

/** Trial values (Joe tunes these; a change needs the next whackRev). Ticks are 60ths of a second. */
export const WHACK_AGREED = {
  hits: 180,
  quick: 20,
  /** The next colour and its countdown show for this long before a switch. */
  warnTicks: 2 * TICKS_PER_SECOND,
  /** Every target may be hit for at least this long. */
  minWindowTicks: 36,
  /** A burrow stays empty at least this long after a gopher has gone. */
  restTicks: 18,
  /** A hit this soon after the target could first be hit is fully quick; from `quickZeroTicks` it is worth nothing. */
  quickFullTicks: 24,
  quickZeroTicks: 36,
  /** The share of the targets, in per cent, that counts as all of them (a level's own `hitsFullPct` comes first). */
  hitsFullPct: 97,
  /** The share of every target's quickness, in per cent, that earns the whole quick part. A missed target adds none. */
  quickFullPct: 70,
  /** A second tap on a burrow this soon after a gopher was tapped there is the same tap. */
  repeatTicks: 12,
  /** The share of the pops up across a switch that wear the next colour, in per cent. */
  nextColourPct: 50,
} as const;

/** Easy's switches are simple: nothing is up across one. */
const whackCrosses = (level?: WhackLevel | null): boolean => level?.cols !== 3;

function buildAgreedSchedule(seed: number, level: WhackLevel | undefined, holes: number): { rng: number; schedule: WhackSchedule } {
  const A = WHACK_AGREED;
  let rng = seed | 0;
  const draw = (bound: number) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const [minFlips, maxFlips] = level?.flips ?? [WHACK_MIN_FLIPS, WHACK_MAX_FLIPS];
  const flipCount = minFlips + draw(maxFlips - minFlips + 1);
  const lastFlip = WHACK_RUN_TICKS - WHACK_NO_FLIP_TAIL_TICKS;
  const period = Math.min(WHACK_MIN_PERIOD_TICKS, Math.floor(lastFlip / (flipCount + 1)));
  const offsets: number[] = [];
  for (let i = 0; i < flipCount; i++) offsets.push(draw(lastFlip - period * flipCount + 1));
  offsets.sort((a, b) => a - b);
  const flips = offsets.map((off, i) => period * (i + 1) + off);

  const at: number[] = [], hole: number[] = [], kind: number[] = [], life: number[] = [], from: number[] = [], to: number[] = [];
  let total = 0;
  let tick = FIRST_POP_TICK;
  let prevHole = -1;
  while (tick < WHACK_RUN_TICKS) {
    let l = whackLife(tick, level);
    const flip = flips.find((f) => tick < f && tick + l > f);
    if (flip !== undefined && !whackCrosses(level)) { tick = flip; continue; }
    const busy = new Set<number>();
    let up = 0;
    for (let i = 0; i < at.length; i++) {
      const end = at[i]! + life[i]!;
      if (end > tick) up += 1;
      if (end + A.restTicks > tick) busy.add(hole[i]!);
    }
    const free: number[] = [];
    for (let h = 0; h < holes; h++) if (!busy.has(h) && h !== prevHole) free.push(h);
    if (up >= (level?.maxUp ?? WHACK_MAX_UP) || free.length === 0) { tick += 1; continue; }
    const h = free[draw(free.length)]!;
    const rule = whackRule(flips, tick);
    let k: number;
    if (tick >= WHACK_NO_BOMB_TICKS && draw(100) < (level?.hedgehogPct ?? WHACK_BOMB_PERCENT)) k = WHACK_BOMB;
    else if (flip !== undefined) k = draw(100) < A.nextColourPct ? rule ^ 1 : rule;
    else k = draw(100) < 65 ? rule : rule ^ 1;
    if (k === rule && tick >= WHACK_RUN_TICKS - WHACK_NO_TARGET_TAIL_TICKS) k = rule ^ 1;
    // A target up across a switch is on for a fair time on its own side: the old colour before it, the next one after it.
    if (flip !== undefined && k === rule && flip - tick < A.minWindowTicks) k = rule ^ 1;
    if (flip !== undefined && k === (rule ^ 1)) l = Math.max(l, flip - tick + A.minWindowTicks);
    let start = 0, end = 0;
    if (k === rule) { start = tick; end = Math.min(tick + l, flip ?? WHACK_RUN_TICKS); }
    else if (flip !== undefined && k !== WHACK_BOMB) { start = flip; end = tick + l; }
    if (end > start) total += 1;
    at.push(tick); hole.push(h); kind.push(k); life.push(l); from.push(start); to.push(end);
    prevHole = h;
    const gap = POP_GAP_START - Math.floor(((POP_GAP_START - POP_GAP_END) * tick) / WHACK_RUN_TICKS) + draw(POP_GAP_JITTER);
    tick += Math.max(1, Math.floor((gap * (level?.gapPct ?? 100)) / 100));
  }
  return { rng, schedule: { flips, at, hole, kind, life, total, from, to } };
}

/** A hit's quickness, 0–WHACK_QUICK_STEPS, from the ticks since that target could first be hit. */
export function whackAgreedQuick(delayTicks: number): number {
  const { quickFullTicks: full, quickZeroTicks: zero } = WHACK_AGREED;
  if (delayTicks <= full) return WHACK_QUICK_STEPS;
  if (delayTicks >= zero) return 0;
  return Math.floor((WHACK_QUICK_STEPS * (zero - delayTicks)) / (zero - full));
}

function stepAgreed(state: WhackState, input: ArcadeInputEvent | null): WhackState {
  const tick = state.tick + 1;
  const s = state.schedule;
  const status = [...state.status];
  const doneTick = [...state.doneTick];
  let { hits, wrong, bombs, empty, taps, next } = state;
  let ag = state.ag!;
  for (let i = 0; i < next; i++) {
    if (status[i] === WHACK_STATUS_UP && tick >= s.at[i]! + s.life[i]!) {
      status[i] = WHACK_STATUS_RETIRED;
      doneTick[i] = tick;
    }
  }
  while (next < s.at.length && s.at[next]! <= tick) {
    status[next] = WHACK_STATUS_UP;
    next += 1;
  }
  if (input && input.k === WHACK_INPUT_TAP) {
    const h = clampInt(input.a, 0, whackHolesOf(state) - 1);
    taps += 1;
    let i = -1;
    let repeat = false;
    for (let k = 0; k < next; k++) {
      if (s.hole[k] !== h) continue;
      if (status[k] === WHACK_STATUS_UP) i = k;
      // The same tap again, on the burrow it just emptied or on a gopher it has already been charged for.
      if (status[k] !== WHACK_STATUS_RETIRED && doneTick[k]! > 0 && tick - doneTick[k]! < WHACK_AGREED.repeatTicks) repeat = true;
    }
    if (i >= 0 && tick >= s.from![i]! && tick < s.to![i]!) {
      status[i] = WHACK_STATUS_HIT;
      doneTick[i] = tick;
      hits += 1;
      const streak = ag.streak + 1;
      ag = { ...ag, streak, best: Math.max(ag.best, streak), quick: ag.quick + whackAgreedQuick(tick - s.from![i]!) };
    } else if (!repeat) {
      ag = { ...ag, streak: 0 };
      if (i < 0) empty += 1;
      else if (s.kind[i] === WHACK_BOMB) { status[i] = WHACK_STATUS_WRONG; doneTick[i] = tick; bombs += 1; }
      else {
        wrong += 1;
        doneTick[i] = tick;
        // Tapped before its colour is on: it costs the 3 and stays up, still there to be hit after the switch.
        if (tick >= s.from![i]!) status[i] = WHACK_STATUS_WRONG;
      }
    }
  }
  return { ...state, tick, status, doneTick, hits, wrong, bombs, empty, taps, next, ag };
}

export interface WhackAgreedScore {
  hits: number;
  quick: number;
  score: number;
}

/**
 * whackRev 8's score: 180 × the share of the targets hit + 20 × the share of their quickness, less 3 for a wrong hat, 3
 * for an empty burrow and 5 for a hedgehog; 0–200, rounded down once at the end. Both shares count every target, so a
 * missed one never helps; the last few per cent may be missed (WHACK_AGREED).
 */
export function whackAgreedScore(state: Pick<WhackState, "hits" | "wrong" | "bombs" | "empty" | "schedule" | "ag">): WhackAgreedScore {
  const A = WHACK_AGREED, total = state.schedule.total;
  if (total <= 0 || !state.ag) return { hits: 0, quick: 0, score: 0 };
  // Whole numbers throughout: hundredths of a target, and of a target's quickness steps.
  const hitsNeed = total * state.ag.hitsFullPct, quickNeed = total * WHACK_QUICK_STEPS * A.quickFullPct;
  const hitsGot = Math.min(hitsNeed, state.hits * 100), quickGot = Math.min(quickNeed, state.ag.quick * 100);
  const cost = state.wrong * WHACK_WRONG_PENALTY + state.empty * WHACK_EMPTY_PENALTY + state.bombs * WHACK_BOMB_PENALTY;
  const hits = Math.floor((A.hits * hitsGot) / hitsNeed);
  const earned = Math.floor((A.hits * hitsGot * quickNeed + A.quick * quickGot * hitsNeed) / (hitsNeed * quickNeed));
  return { hits, quick: earned - hits, score: clampInt(earned - cost, 0, A.hits + A.quick) };
}

/** The switch the banner is counting down to: its tick, or -1 outside the warning. */
export function whackWarning(state: Pick<WhackState, "tick" | "schedule" | "ag">): number {
  if (!state.ag) return -1;
  return state.schedule.flips.find((f) => state.tick < f && f - state.tick <= WHACK_AGREED.warnTicks) ?? -1;
}

const whackAgreedGames = new Map<string, ArcadeGame<WhackState, ArcadeInputEvent | null>>();
/** whackRev 8's game: Normal (no level) or the level's. */
export function whackAgreedGame(level: WhackLevel | null): ArcadeGame<WhackState, ArcadeInputEvent | null> {
  const key = level ? JSON.stringify(level) : "normal";
  let game = whackAgreedGames.get(key);
  if (!game) {
    const lawn = whackLawnFor(WHACK_REV_AGREED, level);
    const holes = lawn.cols * lawn.rows;
    game = {
      ...whackGame,
      init: (seed) => {
        const { rng, schedule } = buildAgreedSchedule(seed, level ?? undefined, holes);
        return {
          ...init(seed, level ?? undefined, holes),
          rng, schedule, cols: lawn.cols, rows: lawn.rows,
          status: schedule.at.map(() => WHACK_STATUS_WAITING),
          doneTick: schedule.at.map(() => 0),
          ag: { streak: 0, best: 0, quick: 0, hitsFullPct: level?.hitsFullPct ?? WHACK_AGREED.hitsFullPct },
        };
      },
      inputRanges: [inputRange(WHACK_INPUT_TAP, [0, holes - 1])],
    };
    whackAgreedGames.set(key, game);
  }
  return game;
}
