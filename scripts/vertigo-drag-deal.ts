/**
 * Vertigo's proved deal on vertigoRev 3 (drag from anywhere, 23 Dec 2026; docs/arcade-standard/vertigo.md "vertigoRev 3"):
 * writes src/lib/duel/vertigoDealV3.server.ts. A seed is kept for a level only when the server's grade of the dealt puzzle
 * gives exactly 200, unflagged, to both of these players, and the course can be flown clean by the wide roads with no boost:
 *
 *  - Drag: two thumbs on a 375 px phone, read by the stage's own reader (vertigoDrag.ts). One steers in whole px, no faster
 *    than THUMB.px a tick, and lifts and lands again when it runs out of screen; the other taps (4 ticks) and flicks (4 ticks).
 *  - Tilt: the phone turned no faster than LEAN.deg a tick, through tilt's own mapping (vertigoSteer.ts vgTiltSteer), with the
 *    same taps and flicks.
 *
 *   bun scripts/vertigo-drag-deal.ts [--check] [--level=<l> --out=<json>] [--from=<dir>]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  VG_CHECKPOINT_INTERVAL,
  VG_INPUT,
  VG_RUN_TICKS,
  VG_STEER_MAX,
  vertigoGameFor,
  vgCheckpoint,
  type VgState,
} from "../src/lib/arcade/vertigo";
import { VgThumbs, vgDragRate, type VgAsked } from "../src/lib/arcade/vertigoDrag";
import {
  VG_DRAG,
  VG_TILT_DEAD_DEG,
  VG_TILT_FULL_DEG,
  VG_TILT_STEP,
  vgTiltSteer,
} from "../src/lib/arcade/vertigoSteer";
import { vgRaceRun } from "../src/lib/arcade/vertigoRaceLine";
import { encodeVertigoRun } from "../src/lib/duel/vertigo";
import type { PuzzleData } from "../src/lib/duel/types";
import { VERTIGO_V2_DEAL } from "../src/lib/duel/vertigoDealV2.server";
import { asPhone, graded, runDealScript, type ActionLevel } from "./action-gameplay-lib";
import { WIDE_NO_BOOST } from "./vertigo-race-deal";

const TICK_MS = 1000 / 60;
/** The steering thumb: 1,200 px a second at most, on a 375 px screen, kept at least `edge` px in, `lift` ticks to lift and land again. */
export const THUMB = { px: 20, width: 375, edge: 14, lift: 6 } as const;
/** The phone turned 120° a second at most. */
export const LEAN = { deg: 2 } as const;
/** The other thumb's gestures: ticks from touching to a tap's lift, and to a flick's 26th px. */
const TAP_TICKS = 4;
const FLICK_TICKS = 4;
/** How a player reads the course ahead (vertigoRaceLine.ts VgRacePlan): the first way that scores 200 proves it. */
type Reading = readonly [early: number, rows: number, room: number, edge?: number];
const READINGS: Record<"drag" | "tilt", readonly Reading[]> = {
  // `edge`: how far in the steering thumb lifts to land again (when it does so is a player's to choose).
  drag: [THUMB.edge, 50, 90, 130].flatMap((edge) =>
    [0, 2, 4, 6].flatMap((rows) =>
      [0, 4, 8].flatMap((early) => [60, 40].map((room): Reading => [early, rows, room, edge])),
    ),
  ),
  tilt: [6, 3, 9, 12, 0, 4, 5, 7].flatMap((rows) =>
    [8, 12, 4, 16].flatMap((early) => [50, 30].map((room): Reading => [early, rows, room])),
  ),
};

export const vertigoDragPuzzle = (seed: number, level: ActionLevel): PuzzleData =>
  ({
    type: "vertigo",
    seed,
    vertigoRev: 3,
    ...(level === "normal" ? {} : { level }),
  }) as PuzzleData;

/** What the stage sends for a tick (puzzles/vertigo.tsx `take`): whole units inside the range, the rest kept. */
export function takeAsked(p: VgAsked, t: number): ArcadeInputEvent | null {
  const a = Math.round(Math.max(-VG_STEER_MAX, Math.min(VG_STEER_MAX, p.a)));
  const b = p.hop ? 1 : 0;
  const c = p.boost ? 1 : 0;
  p.a -= a;
  p.hop = p.boost = false;
  return a || b || c ? { t, k: VG_INPUT, a, b, c, d: 0 } : null;
}

type Touch = (th: VgThumbs, ms: number) => void;

/** The drag player: the steering thumb's own touches as it follows the line, then the other thumb's, all read by VgThumbs. */
export function dragEvents(
  seed: number,
  level: ActionLevel,
  [early, rows, room, edge = THUMB.edge]: Reading,
): ArcadeInputEvent[] {
  const rate = vgDragRate(THUMB.width);
  const script = new Map<number, Touch[]>();
  const on = (t: number, f: Touch) => void script.set(t, [...(script.get(t) ?? []), f]);
  let x = THUMB.width / 2 - 0.5;
  let id = 1;
  let away = 0;
  on(0, (th, ms) => void th.down(1, THUMB.width / 2 - 0.5, 500, ms));
  // The same reading of the same touches as the replay below, so the line is followed on what the game will take.
  const asked: VgAsked = { a: 0, hop: false, boost: false };
  const live = new VgThumbs(asked);
  live.down(id, x, 500, 0);
  const touch = (t: number, f: Touch) => {
    on(t, f);
    f(live, t * TICK_MS);
  };
  const hand = (t: number, want: number): number => {
    const owed = Math.round((want - asked.a) / rate);
    if (away > 0) {
      if (--away === 0) {
        // Landing again on the far side, with the room it needs.
        const at = (x = owed > 0 ? edge + 40 : THUMB.width - edge - 40);
        const n = ++id;
        touch(t, (th, ms) => void th.down(n, at, 500, ms));
      }
    } else {
      const to = Math.max(
        edge,
        Math.min(THUMB.width - edge, x + Math.max(-THUMB.px, Math.min(THUMB.px, owed))),
      );
      const n = id;
      if (to !== x) touch(t, (th, ms) => th.move(n, (x = to), 500, ms, THUMB.width));
      else if (owed) {
        touch(t, (th, ms) => th.up(n, ms));
        away = THUMB.lift;
      }
    }
    return takeAsked(asked, t)?.a ?? 0;
  };
  const { events: ran, state } = vgRaceRun(seed, level, {
    hand,
    pace: THUMB.px * rate,
    early,
    rows,
    room,
  });
  // The other thumb: a tap lifts on its hop's tick, a flick passes its 26th px on its boost's.
  ran.forEach((e, i) => {
    const n = 1000 + i;
    if (e.b) {
      on(e.t - TAP_TICKS, (th, ms) => void th.down(n, 300, 600, ms));
      on(e.t, (th, ms) => th.up(n, ms));
    } else if (e.c) {
      on(e.t - FLICK_TICKS, (th, ms) => void th.down(n, 300, 600, ms));
      for (let k = 1; k <= FLICK_TICKS; k++)
        on(e.t - FLICK_TICKS + k, (th, ms) => th.move(n, 300 + k, 600 - 7 * k, ms, THUMB.width));
      on(e.t + 1, (th, ms) => th.up(n, ms));
    }
  });
  const took: VgAsked = { a: 0, hop: false, boost: false };
  const thumbs = new VgThumbs(took);
  const out: ArcadeInputEvent[] = [];
  for (let t = 0; t <= state.tick; t++) {
    for (const f of script.get(t) ?? []) f(thumbs, t * TICK_MS);
    const e = t ? takeAsked(took, t) : null;
    if (e) out.push(e);
  }
  return out;
}

/** The tilt player: the phone turned towards the lean the line wants, straightening before the ball is there. */
export function tiltEvents(
  seed: number,
  level: ActionLevel,
  [early, rows, room]: Reading,
): ArcadeInputEvent[] {
  const span = VG_TILT_FULL_DEG - VG_TILT_DEAD_DEG;
  /** How much a tick of turning changes the steer. */
  const turn = (VG_TILT_STEP / span) * LEAN.deg;
  let deg = 0;
  const hand = (_t: number, want: number): number => {
    const a = Math.min(VG_TILT_STEP, Math.abs(want), Math.sqrt(1.4 * turn * Math.abs(want)));
    const to = a < 2 ? 0 : Math.sign(want) * (VG_TILT_DEAD_DEG + (a / VG_TILT_STEP) * span);
    deg += Math.max(-LEAN.deg, Math.min(LEAN.deg, to - deg));
    return vgTiltSteer(deg);
  };
  return vgRaceRun(seed, level, { hand, pace: VG_TILT_STEP, early, rows, room }).events;
}

export interface VgDragProof {
  events: ArcadeInputEvent[];
  raw: string;
  state: VgState;
  score: number;
  flagged: boolean;
  extra: Record<string, unknown>;
}

/** A player's run through the server's grade of the dealt puzzle: the first reading that reaches 200, else the best. */
export function vertigoDragProof(
  seed: number,
  level: ActionLevel,
  by: "drag" | "tilt",
): VgDragProof {
  let best: VgDragProof | null = null;
  for (const reading of READINGS[by]) {
    const events = (by === "drag" ? dragEvents : tiltEvents)(seed, level, reading);
    const { state, raw } = asPhone(phone(level), seed, events);
    const g = graded(vertigoDragPuzzle(seed, level), raw);
    const r = { events, raw, state, score: g.score, flagged: g.flagged, extra: g.extra };
    if (r.score === 200 && !r.flagged) return r;
    if (!best || r.score > best.score) best = r;
  }
  return best!;
}
const phone = (level: ActionLevel) => ({
  game: vertigoGameFor(level, 3),
  checkpoint: vgCheckpoint,
  interval: VG_CHECKPOINT_INTERVAL,
  encode: encodeVertigoRun as never,
});

if (import.meta.main)
  runDealScript({
    file: "src/lib/duel/vertigoDealV3.server.ts",
    doc: `Vertigo's proved deal on vertigoRev 3 (drag from anywhere, 23 Dec 2026; built by \`bun scripts/vertigo-drag-deal.ts\`,\n * do not edit): vertigoRev 2's seeds on which both a thumb's drag and a phone's tilt, each held to a person's pace, score\n * exactly 200 through the server's grade of the dealt puzzle, and the wide roads can be flown clean without a boost.`,
    name: "VERTIGO_V3_DEAL",
    pick: "vertigoDealSeedV3",
    candidates: [...new Set(Object.values(VERTIGO_V2_DEAL).flat())],
    keep: (level, seed) => {
      if (!VERTIGO_V2_DEAL[level].includes(seed)) return false;
      const good = (["drag", "tilt"] as const).every((by) => {
        const r = vertigoDragProof(seed, level, by);
        return r.score === 200 && !r.flagged;
      });
      if (!good) return false;
      const w = vgRaceRun(seed, level, WIDE_NO_BOOST).state;
      return w.ended === 1 && w.falls === 0;
    },
  });
