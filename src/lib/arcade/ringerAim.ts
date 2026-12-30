/**
 * What Ringer shows the player about a throw (alleyRollRev 5; phone side, never imported by the sim): where a straight roll
 * of a power comes down and when, where the gold cup will be by then, and where the ball now on its way will land. Every
 * answer is the sim's own step run ahead on a copy, so what is shown is what happens; nothing here changes a state.
 */
import { AR2_VMIN, AR_FLY, AR_INPUT_ROLL, AR_ROLL, type ArBall } from "./alleyroll";
import { ALLEYROLL_REV_FEEL, AR5_VMAX, AR3_F_CALLED, AR3_RING_CY, AR3_RING_H, ar3Cups, arInitV3, stepV3, type Ar3State } from "./ringer3";

export interface ArReach {
  /** The up speed, how far up the board it comes down to the cups' rims (sim px) and the ticks from the swipe to there. */
  c: number;
  y: number;
  ticks: number;
}

/** The furthest up the board a ball's centre goes: the back cushion. */
export const AR5_CUSHION_Y = 291;

let table: ArReach[] | null = null;
/** Straight rolls up the middle of an empty lane, softest to hardest, up to the ones that meet the back cushion. */
export function ar5Reaches(): readonly ArReach[] {
  if (table) return table;
  table = [];
  const s0 = arInitV3(0, "easy", ALLEYROLL_REV_FEEL);
  const base: Ar3State = { ...s0, r3: { ...s0.r3, rings: [], pinX: null, dead: -1 } };
  const hz = AR3_RING_H * 256;
  for (let c = AR2_VMIN; c <= AR5_VMAX; c += 32) {
    let s = stepV3(base, { t: 1, k: AR_INPUT_ROLL, a: 0, b: 0, c, d: 0 });
    let up = false;
    while (s.phase === AR_ROLL || s.phase === AR_FLY) {
      const p = s;
      s = stepV3(s, null);
      if (p.phase === AR_FLY && p.z > hz) up = true;
      if (up && (s.phase !== AR_FLY || s.z <= hz)) {
        table.push({ c, y: (p.y + (p.vy * (p.z - hz)) / Math.max(1, -(p.vz - 64))) / 256, ticks: s.tick - 1 });
        break;
      }
    }
  }
  // Harder than the one that just touches the cushion, a ball comes back off it.
  table.length = table.reduce((m, r, i) => (r.y > table![m]!.y ? i : m), 0) + 1;
  return table;
}

/** Where a power's straight roll comes down (the hardest ones meet the cushion: held to its foot). */
export function ar5ReachOf(c: number): ArReach {
  const t = ar5Reaches();
  const top = t.at(-1)!;
  if (c >= top.c) return { ...top, c };
  // Softer than the softest that clears the rims, it drops nearer still.
  if (c <= t[0]!.c) return { ...t[0]!, c, y: Math.max(0, t[0]!.y - ((t[0]!.c - c) * 8) / 32) };
  const i = (c - t[0]!.c) / 32;
  const [p, q] = [t[Math.floor(i)]!, t[Math.ceil(i)]!];
  const u = i - Math.floor(i);
  return { c, y: p.y + (q.y - p.y) * u, ticks: p.ticks + (q.ticks - p.ticks) * u };
}

/** The straight roll that comes down at a height up the board. */
export function ar5ReachTo(y: number): ArReach {
  const t = ar5Reaches();
  const i = t.findIndex((r) => r.y >= y);
  if (i < 0) return t.at(-1)!;
  if (i === 0) return t[0]!;
  const [p, q] = [t[i - 1]!, t[i]!];
  const u = (y - p.y) / (q.y - p.y);
  return { c: p.c + (q.c - p.c) * u, y, ticks: p.ticks + (q.ticks - p.ticks) * u };
}

/** A swipe takes about this long: what is shown is for a swipe started now. */
export const AR5_SWIPE_TICKS = 9;

/** Where the gold cup will be when a straight ball swiped now gets there, and the ticks until then (sim px on the board). */
export function ar5Lead(s: Ar3State): { x: number; y: number; ticks: number; c: number } {
  let ticks = 100;
  let y = AR3_RING_CY;
  let c = 0;
  for (let n = 0; n < 6; n++) {
    y = ar3Cups(s.r3, Math.round(s.tick + ticks))[s.called]!.y / 256;
    const r = ar5ReachTo(y);
    c = r.c;
    ticks = AR5_SWIPE_TICKS + r.ticks;
  }
  const q = ar3Cups(s.r3, Math.round(s.tick + ticks))[s.called]!;
  return { x: q.x / 256, y: q.y / 256, ticks, c };
}

export interface ArLanding {
  x: number;
  y: number;
  points: number;
  gold: boolean;
  /** The tick it comes down on, and the one it leaves the lip on. */
  tick: number;
}
const landings = new WeakMap<readonly ArBall[], ArLanding>();
/** Where the ball now rolling or in the air comes down (null: none is on its way). */
export function ar5Landing(s: Ar3State): ArLanding | null {
  if (s.phase !== AR_ROLL && s.phase !== AR_FLY) return null;
  const known = landings.get(s.balls);
  if (known) return known;
  let x: Ar3State = { ...s, ended: 0, next: null };
  for (let n = 0; n < 900 && (x.phase === AR_ROLL || x.phase === AR_FLY); n++) x = stepV3({ ...x, ended: 0 }, null);
  const b = x.balls.at(-1)!;
  const at = { x: b.x, y: b.y, points: b.points, gold: ((b.f ?? 0) & AR3_F_CALLED) !== 0, tick: x.phaseTick };
  landings.set(s.balls, at);
  return at;
}
