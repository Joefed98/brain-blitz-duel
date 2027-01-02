/**
 * Return to Sender on senderRev 3 (1 Jan 2027; docs/arcade-standard/sender.md, "Rev 3"): one missile at a time. Its own sim, so the
 * rules that stored rounds on senderRev 1 and 2 play on (sender.ts) are not touched. sender.ts picks between them by the stamp.
 *
 * The ships of a wave fire together, one missile each. A missile inside the well's ring is caught and swings in a lane of its own,
 * faster every lap. A BLINK (the thumb off and back within a fifth of a second) sends the front one, the first caught, and keeps
 * the rest; a LIFT sends them all. The front one leaves the tick the thumb lifts either way; the blink only decides whether the
 * others follow, and until that is known they all but hang still. How far round a missile has swung is how hard it is thrown;
 * three laps make a heavy shot, which goes straight through steel. A missile sent home to the ship of its own colour sinks it in
 * one. A whole volley of three or more caught in one well and sent home from it is a full house.
 *
 * Whole numbers only: places in 1/256 px, a missile's direction in 1/65536 of a turn, its place round the well in 1/2^24 of a turn.
 * Two clocks: `tick` counts the 60 a second the phone and the server both step; `clock` is the world's own, in 1/256 tick, which
 * runs slower in the moment around a full house. The blink is judged on `tick`, so slow motion never changes what a thumb does.
 */
import type { Level } from "@/lib/levels/levels";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { clampInt, rngBelow, rngValue, type ArcadeInputEvent } from "./engine";
import type { SenderShipKind } from "./senderLevels";
import { VOLLEY_LEVELS, volleyShips } from "./senderVolleyLevels";
import { iatan2, icos, isin, isqrt, TRIG_ONE } from "./trig";

const U = 256;
/** One whole turn of a missile's place round the well. */
export const VOLLEY_TURN = 1 << 24;
const FULL_RATE = 256;

const W = 390;
const RUN = 75 * 60;
const DOME_Y = 744;
const DOME_R = 40;
const DOME_HITS = 2;
const domeX = (k: number): number => 75 + k * 120;

/** The well: its reach, where it may be and how fast it follows the thumb, px (a tick). It stays under the ships. */
export const VOLLEY_REACH = 100;
export const VOLLEY_WELL = { left: 10, right: W - 10, top: 350, bottom: 680, speed: 8 } as const;
export const VOLLEY_SHIP_R: Readonly<Record<SenderShipKind, number>> = { gun: 30, twin: 35, heavy: 35, flag: 62 };
/** Ticks before the next well: after a lift, and after it snaps. */
const COOL_LIFT = 4;
const COOL_SNAP = 60;

/**
 * A thumb off for no longer than this is a blink, longer is a lift. The phone judges it on the touches' own times (senderThumb.ts), so a
 * slow frame can't turn one into the other, and says so: SENDER_INPUT_GONE is "off too long". The sim alone would wait
 * SENDER_BLINK_MOST ticks and then call it a lift itself, which is as far as a stretched frame can carry a true blink.
 */
export const SENDER_BLINK_MS = 200;
export const SENDER_BLINK = 12;
export const SENDER_BLINK_MOST = 18;
/** The lift input's `a`: the thumb came off; it has been off too long to be a blink. */
export const SENDER_LIFT_OFF = 0;
export const SENDER_LIFT_GONE = 1;
/** How near the thumb must come back to where it left, px. */
export const SENDER_BLINK_NEAR = 110;
/** While the thumb is off, what is still held moves at this share of its pace, 1/256. */
const HANG = 31;

/** Swung this far round (70 degrees), a missile is ready to throw. */
export const VOLLEY_READY = Math.trunc((VOLLEY_TURN * 70) / 360);
/** The lanes in the well, from the one that goes next inwards, px; and so the most it holds. */
export const VOLLEY_LANES = [80, 60, 44, 31, 21] as const;
/** A lap's length in ticks at the start of lap 1, 2, 3, and from then on. */
const LAP = [114, 88, 68, 58] as const;
/** Laps that make a shot heavy. */
export const VOLLEY_HEAVY = 3 * VOLLEY_TURN;

/** Ticks a ship takes to come down into the sky, and winds up before it fires. */
export const VOLLEY_ARRIVE = 44;
export const VOLLEY_WIND_UP = 34;

/** Slow motion, as a share of the world's pace (1/256): the last of a volley near home, and the moment it gets there. */
const SLOW_NEAR = 102;
const SLOW_FULL = 31;
const SLOW_NEAR_PX = 150;
/** The full house's moment: this many ticks at SLOW_FULL, then back to full pace over the rest. */
export const VOLLEY_FULL_HOLD = 66;
export const VOLLEY_FULL_TICKS = 96;

/** A volley this big can be a full house. */
export const VOLLEY_FULL_MIN = 3;

export interface VolleyShipPlan {
  kind: SenderShipKind;
  colour: number;
  /** The middle of its drift, 1/256 px, and how far it goes either side. */
  x: number;
  y: number;
  sway: number;
  /** Its swing: how far round a tick takes it (1/2^24 of a turn), which way and where it starts. */
  step: number;
  dir: 1 | -1;
  phase: number;
  weave: number;
  bob: number;
}
export interface VolleyPlan {
  waves: readonly (readonly VolleyShipPlan[])[];
  ships: number;
  /** Every volley's own stream comes from this, its wave and its number in the wave, never from what a player did. */
  aim: number;
}
export interface VolleyShip {
  id: number;
  kind: SenderShipKind;
  plan: VolleyShipPlan;
  /** Its place in the wave. */
  at: number;
  /** The world clock when it came. */
  born: number;
  x: number;
  y: number;
  /** Steel plates left, and hits left from others' missiles (the flagship: from its own). */
  armour: number;
  hp: number;
  most: number;
  /** The tick it was last hit (0: never); how far it is through winding up, 0 to 256. */
  hit: number;
  load: number;
}
export interface VolleyMissile {
  id: number;
  colour: number;
  /** A heavy ship's own missile, bigger and slower. Not the same as a heavy shot. */
  big: boolean;
  volley: number;
  x: number;
  y: number;
  /** Flying: the way it points and its speed, 1/256 px a tick. */
  angle: number;
  speed: number;
  /** The speed it fell at. */
  fell: number;
  /** World ticks left (1/256) in which the well can't take it back. */
  loose: number;
  /** In the well: its place round it, its pace (signed) and how far it has swung, all 1/2^24 of a turn; and its distance out, 1/256 px. */
  th: number;
  om: number;
  swept: number;
  r: number;
  /** Thrown: a heavy shot, the well it left, whether it was on its way home, and the ships it has been through. */
  heavy: boolean;
  well: number;
  home: boolean;
  through: readonly number[];
  thrown: number;
}
export interface VolleyWell {
  id: number;
  x: number;
  y: number;
  /** Which way everything in it goes round: the first one caught decides. 0: nothing yet. */
  dir: -1 | 0 | 1;
  /** World time it has been holding something, 1/256 tick. */
  strain: number;
  /** The tick the thumb came off it (0: it is on), where, and whether that sent one. */
  off: number;
  offX: number;
  offY: number;
  sent: boolean;
}
/** The thumb on the glass: where it points, and how far the well sits from there (it never jumps when a thumb comes back). */
export interface VolleyPress {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** It has had its well: nothing opens until it lifts. */
  used: boolean;
}
export interface VolleyRecord {
  id: number;
  size: number;
  home: number;
  well: number;
  lost: boolean;
  /** For the drawing alone: where each one went home, and where the well stood when the last one left it. */
  paths: readonly { x: number; y: number; colour: number }[];
  fromX: number;
  fromY: number;
}
interface Firing {
  ship: number;
  dx: number;
  at: number;
  column: number;
  volley: number;
}

/** A moment the drawing and the sounds show; the sim never reads one back. */
export interface VolleyMoment {
  t: number;
  k:
    | "well" | "catch" | "yours" | "lap" | "throw" | "blink" | "lift" | "snap" | "fire" | "wave" | "hit" | "strip" | "armour" | "sunk" | "chain" | "full"
    | "wide" | "burst" | "crack" | "dome" | "win" | "lost" | "time";
  x: number;
  y: number;
  /** A colour; a wave or a dome; laps; how many held, thrown or home. */
  n: number;
  own?: 0 | 1;
  kind?: SenderShipKind;
  colour?: number;
  heavy?: boolean;
  /** Full: where each went home (x and y are where they all left from). Chain: out of how many. Blink: ticks the thumb was off. */
  of?: number;
  paths?: VolleyRecord["paths"];
}

export interface VolleyState {
  rev: 3;
  level: Level;
  plan: VolleyPlan;
  tick: number;
  clock: number;
  /** How fast the world ran this tick, 1/256. */
  rate: number;
  wave: number;
  gap: number;
  ships: readonly VolleyShip[];
  falling: readonly VolleyMissile[];
  held: readonly VolleyMissile[];
  shots: readonly VolleyMissile[];
  well: VolleyWell | null;
  cool: number;
  press: VolleyPress | null;
  /** Volleys still in the air, newest last; how many this wave has fired. */
  volleys: readonly VolleyRecord[];
  fired: number;
  firing: readonly Firing[];
  fireAt: number;
  firedAt: number;
  quiet: number;
  /** Ticks left of a full house's moment. */
  slow: number;
  domes: readonly number[];
  sunk: number;
  /** Ships sunk by their own missiles. */
  returned: number;
  full: number;
  /** The most of one volley sent home from one well. */
  best: number;
  blinks: number;
  lifts: number;
  nextId: number;
  /** 0 running, 1 every wave cleared, 2 the city lost, 3 the clock. */
  ended: 0 | 1 | 2 | 3;
  endTick: number;
  acted: 0 | 1;
  moments: readonly VolleyMoment[];
}

const turnTo = (a: number, b: number): number => ((b - a + 32768) & 65535) - 32768;
const mod = (v: number, n: number): number => ((v % n) + n) % n;
const near = (ax: number, ay: number, bx: number, by: number, r: number): boolean => (ax - bx) * (ax - bx) + (ay - by) * (ay - by) < r * r;
export const volleyMissileR = (m: Pick<VolleyMissile, "big">): number => (m.big ? 12 : 9);

/* ================================ The deal ================================ */

/** Which ships, where and with whom. A level has the same ships in every deal, and the first wave is always plain gunships. */
export function volleyPlan(seed: number, level: Level): VolleyPlan {
  const o = VOLLEY_LEVELS[level];
  let s = seed | 0;
  const r = (n: number): number => {
    const d = rngBelow(s, n);
    s = d.state;
    return d.value;
  };
  const shuffle = <T>(list: T[]): T[] => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = r(i + 1);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const ship = (kind: SenderShipKind, x: number, y: number, colour: number): VolleyShipPlan => {
    const edge = (VOLLEY_SHIP_R[kind] + 2) * U;
    const want = Math.trunc((o.sway * U * (kind === "twin" ? 135 : kind === "flag" ? 110 : 100)) / 100);
    const sway = Math.min(want, Math.trunc((W * U - edge * 2) / 2));
    const period = Math.trunc((o.period * (kind === "twin" ? 80 : kind === "heavy" ? 120 : 100) * (900 + r(201))) / 100_000);
    return {
      kind, colour, y, sway,
      x: clampInt(x, edge + sway, W * U - edge - sway),
      step: Math.trunc(VOLLEY_TURN / period),
      dir: r(2) === 0 ? -1 : 1,
      phase: r(VOLLEY_TURN),
      weave: kind === "twin" ? Math.trunc((o.weave * 7) / 5) : o.weave,
      bob: o.bob * U,
    };
  };
  const rest = o.waves.slice(1).reduce((n, w) => n + w, 0);
  const bag = shuffle(Array.from({ length: rest }, (_, k): SenderShipKind => (k < o.heavies ? "heavy" : k < o.heavies + o.twins ? "twin" : "gun")));
  let colour = r(5);
  const waves = o.waves.map((many, k) => {
    const slots = shuffle(Array.from({ length: many }, (_, i) => i));
    const up = r(2);
    const wide = Math.trunc((W * U) / many);
    return slots.map((slot) =>
      ship(k === 0 ? "gun" : bag.pop()!, wide * slot + (wide >> 1) + Math.trunc((wide * (r(221) - 110)) / 1000), (96 + ((slot + up) % 2) * 92) * U + (r(15) - 7) * U, colour++ % 5),
    );
  });
  waves.push([ship("flag", (W / 2) * U, 158 * U, colour++ % 5)]);
  return { waves, ships: volleyShips(o), aim: r(0x7fffffff) };
}

/** Where a ship is at a moment of the world clock: a drift from side to side, a quicker weave on top, and a bob. */
export function volleyShipAt(p: VolleyShipPlan, clock: number): { x: number; y: number } {
  const a = p.phase + p.dir * Math.trunc((clock * p.step) / FULL_RATE);
  const at = (v: number): number => isin(mod(v, VOLLEY_TURN) >> 8);
  const swing = at(a) * FULL_RATE + p.weave * (p.weave ? at(Math.trunc((a * 27) / 10) + 2_670_177) : 0);
  return {
    x: p.x + Math.trunc((p.sway * swing) / ((FULL_RATE + p.weave) * TRIG_ONE)),
    y: p.y + (p.bob ? Math.trunc((p.bob * at(Math.trunc((a * 19) / 10))) / TRIG_ONE) : 0),
  };
}

export function volleyInit(seed: number, level: Level): VolleyState {
  return {
    rev: 3, level, plan: volleyPlan(seed, level), tick: 0, clock: 0, rate: FULL_RATE, wave: -1, gap: 0, ships: [], falling: [], held: [], shots: [], well: null, cool: 0, press: null,
    volleys: [], fired: 0, firing: [], fireAt: 0, firedAt: 0, quiet: 0, slow: 0, domes: [DOME_HITS, DOME_HITS, DOME_HITS], sunk: 0, returned: 0, full: 0, best: 0, blinks: 0, lifts: 0,
    nextId: 1, ended: 0, endTick: 0, acted: 0, moments: [],
  };
}

/* ================================ The throw ================================ */

export const volleyLaps = (m: Pick<VolleyMissile, "swept">): number => Math.trunc(m.swept / VOLLEY_TURN);
/** How fast a missile swings after so much of it, 1/2^24 of a turn a tick. */
export function volleyPace(swept: number): number {
  const k = Math.min(VOLLEY_HEAVY, swept);
  const i = Math.min(2, Math.trunc(k / VOLLEY_TURN));
  const lap = LAP[i]! * U + Math.trunc(((LAP[i + 1]! - LAP[i]!) * U * (k - i * VOLLEY_TURN)) / VOLLEY_TURN);
  return Math.trunc((VOLLEY_TURN * U) / lap);
}
/** How fast it leaves, 1/256 px a tick: a half turn is a slow lob, three laps is more than twice that. */
export const volleyThrow = (swept: number): number => 794 + Math.trunc((384 * Math.min(VOLLEY_HEAVY, swept)) / VOLLEY_TURN);
/** The way a held missile points: along its circle. */
export const volleyHeading = (m: Pick<VolleyMissile, "th">, dir: number): number => ((m.th >> 8) + dir * 16384) & 65535;

export function volleyShipOf(ships: readonly VolleyShip[], colour: number): VolleyShip | undefined {
  return ships.find((q) => q.plan.colour === colour);
}
/** The missile a blink sends: the first one caught that has swung far enough. */
export const volleyFront = (s: Pick<VolleyState, "held">): VolleyMissile | undefined => s.held.find((m) => m.swept >= VOLLEY_READY);

export interface VolleyAim {
  angle: number;
  speed: number;
  ship: VolleyShip | undefined;
  /** It would reach its own ship with nothing in the way. */
  home: boolean;
  /** Another ship is in the way of it. */
  blocked: boolean;
}
/**
 * Where a held missile would go, let go of now. A line that only just passes its own ship is turned onto the ship's edge, leading
 * its drift; a thumb a shade late gets two ticks' swing more. Only its own ship ever pulls a shot.
 */
export function volleyAim(s: Pick<VolleyState, "ships" | "level" | "clock">, m: VolleyMissile, dir: number): VolleyAim {
  const angle = volleyHeading(m, dir);
  const speed = volleyThrow(m.swept);
  const q = volleyShipOf(s.ships, m.colour);
  const out: VolleyAim = { angle, speed, ship: q, home: false, blocked: false };
  if (!q) return out;
  let p = { x: q.x, y: q.y };
  let d = 0;
  for (let i = 0; i < 4; i++) {
    d = isqrt((p.x - m.x) ** 2 + (p.y - m.y) ** 2);
    p = volleyShipAt(q.plan, s.clock + Math.trunc((d * U) / speed));
  }
  const off = turnTo(angle, iatan2(p.y - m.y, p.x - m.x));
  const past = Math.abs(off) - iatan2((VOLLEY_SHIP_R[q.kind] + volleyMissileR(m) - 7) * U, d);
  if (past > 0) {
    const late = off * dir < 0 ? volleyPace(m.swept) >> 7 : 0;
    if (past > VOLLEY_LEVELS[s.level].assist + late) return out;
    out.angle = (angle + (off > 0 ? past : -past)) & 65535;
  }
  // Another ship in the way stops it, and it is left on the line the player gave it. A heavy shot goes through.
  if (m.swept < VOLLEY_HEAVY && s.ships.length > 1) {
    const steps = Math.trunc(d / speed);
    const [c, n] = [icos(out.angle), isin(out.angle)];
    for (let i = 2; i < steps; i += 2) {
      const x = m.x + Math.trunc((c * speed * i) / TRIG_ONE);
      const y = m.y + Math.trunc((n * speed * i) / TRIG_ONE);
      for (const z of s.ships) {
        if (z === q) continue;
        const at = volleyShipAt(z.plan, s.clock + i * U);
        if (!near(at.x, at.y, x, y, (VOLLEY_SHIP_R[z.kind] + volleyMissileR(m) - 3) * U)) continue;
        out.angle = angle;
        out.blocked = true;
        return out;
      }
    }
  }
  out.home = true;
  return out;
}

/* ================================ One tick ================================ */

const MOMENT_TICKS = 150;
type Draft = { -readonly [K in keyof VolleyState]: VolleyState[K] };

export function volleyStep(state: VolleyState, input: ArcadeInputEvent | null): VolleyState {
  if (state.ended) return state;
  const o = VOLLEY_LEVELS[state.level];
  const s: Draft = { ...state, tick: state.tick + 1 };
  const ships: VolleyShip[] = state.ships.map((q) => ({ ...q, load: 0 }));
  let falling: VolleyMissile[] = state.falling.map((m) => ({ ...m }));
  let held: VolleyMissile[] = state.held.map((m) => ({ ...m }));
  let shots: VolleyMissile[] = state.shots.map((m) => ({ ...m }));
  const volleys: VolleyRecord[] = state.volleys.map((v) => ({ ...v }));
  let w: VolleyWell | null = state.well && { ...state.well };
  let press: VolleyPress | null = state.press && { ...state.press };
  s.ships = ships;
  s.volleys = volleys;
  s.domes = state.domes.slice();
  const domes = s.domes as number[];

  let first = 0;
  while (first < state.moments.length && state.moments[first]!.t < s.tick - MOMENT_TICKS) first++;
  let moments = first ? state.moments.slice(first) : state.moments;
  let fresh = first > 0;
  const say = (k: VolleyMoment["k"], x: number, y: number, n = 0, more?: Partial<VolleyMoment>): void => {
    if (!fresh) moments = moments.slice();
    fresh = true;
    (moments as VolleyMoment[]).push({ t: s.tick, k, x, y, n, ...more });
  };
  const spoil = (m: VolleyMissile): void => {
    const v = volleys.find((q) => q.id === m.volley);
    if (v) v.lost = true;
  };
  const finish = (how: 1 | 2 | 3): VolleyState => {
    s.ended = how;
    s.endTick = s.tick;
    say(how === 1 ? "win" : how === 2 ? "lost" : "time", (W / 2) * U, (how === 2 ? DOME_Y : 200) * U);
    return done();
  };
  const done = (): VolleyState => {
    s.falling = falling;
    s.held = held;
    s.shots = shots;
    s.well = w;
    s.press = press;
    s.moments = moments;
    // A volley nothing of which is left in the air is over.
    const live = (id: number): boolean => s.firing.some((f) => f.volley === id) || falling.some((m) => m.volley === id) || held.some((m) => m.volley === id) || shots.some((m) => m.volley === id);
    if (volleys.length > 1) s.volleys = volleys.filter((v, i) => i === volleys.length - 1 || live(v.id));
    return s;
  };

  /* How fast the world runs this tick: slower while the last of a volley comes home, slowest when it gets there. */
  let rate = FULL_RATE;
  if (s.slow) {
    s.slow--;
    const into = VOLLEY_FULL_TICKS - s.slow;
    rate = into <= VOLLEY_FULL_HOLD ? SLOW_FULL : SLOW_FULL + Math.trunc(((FULL_RATE - SLOW_FULL) * (into - VOLLEY_FULL_HOLD)) / (VOLLEY_FULL_TICKS - VOLLEY_FULL_HOLD));
  } else
    for (const m of shots) {
      const v = m.home ? volleys.find((q) => q.id === m.volley) : undefined;
      if (!v || v.lost || v.size < VOLLEY_FULL_MIN || v.home !== v.size - 1 || v.well !== m.well) continue;
      const q = volleyShipOf(ships, m.colour);
      if (q && near(q.x, q.y, m.x, m.y, SLOW_NEAR_PX * U)) rate = SLOW_NEAR;
    }
  s.rate = rate;
  s.clock += rate;

  /* ---- The thumb. ---- */
  const launch = (m: VolleyMissile, well: VolleyWell): void => {
    const go = volleyAim({ ships, level: s.level, clock: s.clock }, m, well.dir);
    m.angle = go.angle;
    m.speed = go.speed;
    m.home = go.home;
    m.heavy = m.swept >= VOLLEY_HEAVY;
    m.well = well.id;
    m.thrown = s.tick;
    const v = volleys.find((q) => q.id === m.volley);
    if (v) [v.fromX, v.fromY] = [well.x, well.y];
    shots.push(m);
    say("throw", m.x, m.y, Math.min(3, volleyLaps(m)), { colour: m.colour, heavy: m.heavy });
  };
  const sendFront = (well: VolleyWell): boolean => {
    const m = held.find((h) => h.swept >= VOLLEY_READY);
    if (!m) return false;
    held = held.filter((h) => h !== m);
    launch(m, well);
    return true;
  };
  /** Everything goes: what is ready is thrown, what was only just caught flies on. Held too long, it all comes down on the city. */
  const letAllGo = (well: VolleyWell, how: "lift" | "snap"): void => {
    say(how, well.x, well.y, held.length);
    for (const m of held) {
      if (how === "lift" && m.swept >= VOLLEY_READY) {
        launch(m, well);
        continue;
      }
      m.angle = volleyHeading(m, well.dir);
      m.speed = m.fell;
      m.loose = 40 * U;
      if (how === "snap") {
        m.speed = Math.trunc((m.fell * 27) / 20);
        let to = m.x;
        let low = Infinity;
        for (let k = 0; k < 3; k++) {
          const far = Math.abs(domeX(k) * U - m.x);
          if (domes[k] && far < low) [low, to] = [far, domeX(k) * U];
        }
        m.angle = iatan2((DOME_Y - 14) * U - m.y, to - m.x);
      }
      falling.push(m);
      spoil(m);
    }
    held = [];
    w = null;
    s.cool = how === "snap" ? COOL_SNAP : COOL_LIFT;
  };
  const dropWell = (): void => {
    w = null;
    s.cool = COOL_LIFT;
  };

  if (s.cool) s.cool--;
  if (input && input.k === 1) {
    const [x, y] = [input.a * U, input.b * U];
    if (press) {
      press.x = x;
      press.y = y;
    } else {
      press = { x, y, dx: 0, dy: 0, used: false };
      if (w && w.off) {
        if (near(x, y, w.offX, w.offY, SENDER_BLINK_NEAR * U)) {
          // Back in time. The well stays where it is and the thumb carries on from there.
          press.dx = w.x - x;
          press.dy = w.y - y;
          press.used = true;
          if (w.sent) {
            s.blinks++;
            say("blink", w.x, w.y, held.length, { of: s.tick - w.off });
          }
          w.off = 0;
          w.sent = false;
        } else {
          // Somewhere else: that was a lift, and this is a new well.
          if (held.length) {
            s.lifts++;
            letAllGo(w, "lift");
          } else dropWell();
          s.cool = 0;
        }
      }
    }
  } else if (input && input.k === 2 && input.a === SENDER_LIFT_OFF && press) {
    press = null;
    if (w && !w.off) {
      w.off = s.tick;
      w.offX = state.press!.x;
      w.offY = state.press!.y;
      w.sent = sendFront(w);
      // Nothing sent and nothing held: the well simply closes. After the only one has gone it still waits a blink for the thumb.
      if (!held.length && !w.sent) {
        say("lift", w.x, w.y, 0);
        dropWell();
      }
    }
  }
  if (w && w.off && (s.tick - w.off >= SENDER_BLINK_MOST || (input?.k === 2 && input.a === SENDER_LIFT_GONE))) {
    if (held.length) {
      s.lifts++;
      letAllGo(w, "lift");
    } else dropWell();
  }
  if (!w && press && !press.used && !s.cool) {
    press.used = true;
    s.acted = 1;
    w = { id: s.nextId++, x: clampInt(press.x, VOLLEY_WELL.left * U, VOLLEY_WELL.right * U), y: clampInt(press.y, VOLLEY_WELL.top * U, VOLLEY_WELL.bottom * U), dir: 0, strain: 0, off: 0, offX: 0, offY: 0, sent: false };
    say("well", w.x, w.y);
  }
  // What is held all but stops while the thumb is off.
  const flow = w && w.off ? Math.trunc((rate * HANG) / FULL_RATE) : rate;
  if (w) {
    if (press && !w.off) {
      const dx = clampInt(press.x + press.dx, VOLLEY_WELL.left * U, VOLLEY_WELL.right * U) - w.x;
      const dy = clampInt(press.y + press.dy, VOLLEY_WELL.top * U, VOLLEY_WELL.bottom * U) - w.y;
      const d = isqrt(dx * dx + dy * dy);
      const go = VOLLEY_WELL.speed * U;
      w.x += d > go ? Math.trunc((dx * go) / d) : dx;
      w.y += d > go ? Math.trunc((dy * go) / d) : dy;
    }
    if (held.length) w.strain += flow;
    else {
      w.strain = 0;
      w.dir = 0;
    }
    if (w.strain > o.hold * U) letAllGo(w, "snap");
  }

  /* ---- The waves. ---- */
  if (!ships.length) {
    s.gap += rate;
    if (s.wave >= s.plan.waves.length - 1) {
      // Shots already on their way still count, and a full house has its moment before the run ends on it.
      if (!s.slow && (!shots.length || s.gap > 60 * U)) return finish(1);
    } else if (s.gap > 22 * U) {
      s.gap = 0;
      s.wave++;
      s.fired = 0;
      s.firing = [];
      s.fireAt = s.clock + 40 * U;
      s.plan.waves[s.wave]!.forEach((plan, at) => {
        const most = plan.kind === "flag" ? o.plates : plan.kind === "gun" ? 2 : 3;
        ships.push({ id: s.nextId++, kind: plan.kind, plan, at, born: s.clock, x: plan.x, y: -80 * U, armour: o.armour && plan.kind === "heavy" ? 2 : 0, hp: most, most, hit: 0, load: 0 });
      });
      say("wave", (W / 2) * U, 200 * U, s.wave);
    }
  }
  for (const q of ships) {
    const at = volleyShipAt(q.plan, s.clock);
    const left = FULL_RATE - Math.min(FULL_RATE, Math.trunc((s.clock - q.born) / VOLLEY_ARRIVE));
    q.x = at.x;
    q.y = at.y - Math.trunc(((at.y + 80 * U) * left * left * left) / (FULL_RATE * FULL_RATE * FULL_RATE));
  }

  /* ---- They fire together, one missile each; the flagship fires a whole volley alone. ---- */
  if (s.firing.length) {
    const wait: Firing[] = [];
    for (const f of s.firing) {
      const q = ships.find((z) => z.id === f.ship);
      if (!q) {
        const v = volleys.find((z) => z.id === f.volley);
        if (v) v.lost = true;
        continue;
      }
      if (f.at > s.clock) {
        q.load = Math.max(q.load, clampInt(FULL_RATE - Math.trunc((f.at - s.clock) / VOLLEY_WIND_UP), 0, FULL_RATE));
        wait.push(f);
        continue;
      }
      const big = q.kind === "heavy";
      const x = q.x + f.dx;
      const y = q.y + (VOLLEY_SHIP_R[q.kind] - 4) * U;
      // The dome whose line comes down nearest the volley's own column.
      let dome = domeX(1) * U;
      let low = Infinity;
      for (let k = 0; k < 3; k++) {
        if (!domes[k]) continue;
        const at = x + Math.trunc(((domeX(k) * U - x) * (480 * U - y)) / ((DOME_Y - 14) * U - y));
        if (Math.abs(at - f.column) < low) [low, dome] = [Math.abs(at - f.column), domeX(k) * U];
      }
      const speed = big ? Math.trunc((o.speed * 4) / 5) : o.speed;
      falling.push({ id: s.nextId++, colour: q.plan.colour, big, volley: f.volley, x, y, angle: iatan2((DOME_Y - 14) * U - y, dome - x), speed, fell: speed, loose: 0, th: 0, om: 0, swept: 0, r: 0, heavy: false, well: 0, home: false, through: [], thrown: 0 });
      say("fire", x, y, q.plan.colour);
    }
    s.firing = wait;
  } else if (ships.length && s.clock >= s.fireAt) {
    // The next volley: once the last has been dealt with, or after so long whatever you do.
    s.quiet = held.length || falling.length || shots.length ? 0 : s.quiet + rate;
    if (!s.fired || s.quiet >= o.gap * U || s.clock - s.firedAt >= o.cap * U) {
      const own = (ship: number, k: number): number => rngValue((s.plan.aim + Math.imul(s.wave * 64 + s.fired + 1, 0x6d2b79f5) + Math.imul(ship * 8 + k + 1, 0x1b873593)) | 0) >>> 0;
      const column = (145 + (own(7, 0) % 101)) * U;
      const wild = (ship: number, k: number): number => column + Math.trunc((((own(ship, k) % 513) - 256) * o.spread * 8) / 5);
      const id = s.nextId++;
      const firing: Firing[] = [];
      const order = ships.map((q) => ({ q, key: own(q.at, 1) })).sort((a, b) => a.key - b.key || a.q.at - b.q.at);
      order.forEach(({ q }, i) => {
        if (q.kind === "flag") for (let k = 0; k < o.plates; k++) firing.push({ ship: q.id, dx: (2 * k - (o.plates - 1)) * 12 * U, at: s.clock + (VOLLEY_WIND_UP + k * 17) * U, column: wild(q.at, 2 + k), volley: id });
        // A heavy fires with the rest and its slower missile comes down last: the last one into the well, with the longest to swing.
        else firing.push({ ship: q.id, dx: 0, at: s.clock + (VOLLEY_WIND_UP + (q.kind === "heavy" ? 16 : i * 9)) * U + (q.kind === "heavy" ? 0 : own(q.at, 3) % (12 * U)), column: wild(q.at, 2), volley: id });
      });
      s.firing = firing;
      volleys.push({ id, size: firing.length, home: 0, well: 0, lost: false, paths: [], fromX: 0, fromY: 0 });
      s.fired++;
      s.firedAt = s.clock;
      s.fireAt = s.clock + 90 * U;
      s.quiet = 0;
    }
  }

  /* ---- What the well holds. ---- */
  if (w && !w.off) {
    const into = w;
    falling = falling.filter((m) => {
      if (m.loose || held.length >= VOLLEY_LANES.length || !near(into.x, into.y, m.x, m.y, VOLLEY_REACH * U)) return true;
      const dx = m.x - into.x;
      const dy = m.y - into.y;
      const turn = Math.trunc((dx * isin(m.angle) - dy * icos(m.angle)) / TRIG_ONE);
      if (!into.dir) into.dir = turn >= 0 ? 1 : -1;
      m.r = Math.max(8 * U, isqrt(dx * dx + dy * dy));
      m.th = iatan2(dy, dx) << 8;
      // The swing it comes in with is its own: a weight caught, not a thing switched on.
      m.om = clampInt(Math.trunc((turn * m.speed * 2_670_177) / (m.r * m.r)), -160_210, 160_210);
      m.swept = 0;
      held.push(m);
      const v = volleys.find((q) => q.id === m.volley);
      if (v) {
        if (!v.well) v.well = into.id;
        if (v.well !== into.id) v.lost = true;
      }
      say("catch", m.x, m.y, held.length, { colour: m.colour });
      return false;
    });
  }
  if (w) {
    const dir = w.dir;
    for (const [i, m] of held.entries()) {
      const was = m.swept;
      m.om += Math.trunc((dir * volleyPace(m.swept) - m.om) * 36 / 256);
      const by = Math.trunc((m.om * flow) / FULL_RATE);
      m.th = mod(m.th + by, VOLLEY_TURN);
      if (by * dir > 0) m.swept += Math.abs(by);
      m.r += Math.trunc(((VOLLEY_LANES[i]! * U - m.r) * Math.max(flow, 128)) / 2560);
      const a = m.th >> 8;
      m.x = w.x + Math.trunc((icos(a) * m.r) / TRIG_ONE);
      m.y = w.y + Math.trunc((isin(a) * m.r) / TRIG_ONE);
      if (was < VOLLEY_READY && m.swept >= VOLLEY_READY) say("yours", m.x, m.y, m.colour);
      const lap = volleyLaps(m);
      if (lap > Math.trunc(was / VOLLEY_TURN) && lap <= 3) say("lap", m.x, m.y, lap, { colour: m.colour, own: i === 0 ? 1 : 0 });
    }
  }

  /* ---- What flies. ---- */
  const fly = (m: VolleyMissile): void => {
    m.x += Math.trunc((icos(m.angle) * m.speed * rate) / (TRIG_ONE * FULL_RATE));
    m.y += Math.trunc((isin(m.angle) * m.speed * rate) / (TRIG_ONE * FULL_RATE));
  };
  /** Come down: on a dome's glass, or on the ground. */
  const landed = (m: VolleyMissile): boolean => {
    for (let k = 0; k < 3; k++) {
      if (!domes[k] || !near(domeX(k) * U, DOME_Y * U, m.x, m.y, (DOME_R + volleyMissileR(m)) * U)) continue;
      domes[k] = domes[k]! - 1;
      say(domes[k] ? "crack" : "dome", domeX(k) * U, DOME_Y * U, k);
      return true;
    }
    if (m.y <= DOME_Y * U) return false;
    say("burst", m.x, m.y, m.colour);
    return true;
  };
  falling = falling.filter((m) => {
    if (m.loose) m.loose = Math.max(0, m.loose - rate);
    fly(m);
    if (m.x >= -30 * U && m.x <= (W + 30) * U && m.y >= -60 * U && !landed(m)) return true;
    spoil(m);
    return false;
  });

  const sink = (q: VolleyShip, own: boolean): void => {
    ships.splice(ships.indexOf(q), 1);
    s.sunk++;
    if (own) s.returned++;
    say("sunk", q.x, q.y, q.plan.colour, { own: own ? 1 : 0, kind: q.kind });
  };
  /** One has gone home. When all of its volley has, from one well, that is a full house. */
  const wentHome = (m: VolleyMissile, q: VolleyShip): void => {
    const v = volleys.find((z) => z.id === m.volley);
    if (!v || v.lost || v.well !== m.well) return;
    v.home++;
    v.paths = [...v.paths, { x: q.x, y: q.y, colour: m.colour }];
    s.best = Math.max(s.best, v.home);
    if (v.home === v.size && v.size >= VOLLEY_FULL_MIN) {
      s.full++;
      s.slow = VOLLEY_FULL_TICKS;
      say("full", v.fromX, v.fromY, v.size, { paths: v.paths });
    } else if (v.home > 1) say("chain", q.x, q.y, v.home, { of: v.size });
  };
  /** A shot of yours on a ship. True when the shot is spent. */
  const strike = (m: VolleyMissile, q: VolleyShip): boolean => {
    q.hit = s.tick;
    if (q.plan.colour === m.colour) {
      if (q.armour && !m.heavy) {
        q.armour--;
        say("strip", m.x, m.y, m.colour);
      } else {
        q.hp = q.kind === "flag" ? q.hp - 1 : 0;
        if (q.hp > 0) say("hit", m.x, m.y, m.colour, { own: 1, kind: q.kind });
        else sink(q, true);
      }
      wentHome(m, q);
      return true;
    }
    if (q.armour && !m.heavy) {
      say("armour", m.x, m.y, m.colour, { kind: q.kind });
      spoil(m);
      return true;
    }
    q.armour = 0;
    q.hp -= m.heavy ? 2 : 1;
    if (q.hp <= 0) sink(q, false);
    else say("hit", m.x, m.y, m.colour, { own: 0, kind: q.kind });
    if (m.heavy) return false;
    spoil(m);
    return true;
  };
  shots = shots.filter((m) => {
    fly(m);
    if (m.x < -30 * U || m.x > (W + 30) * U || m.y < -40 * U) {
      say("wide", clampInt(m.x, 14 * U, (W - 14) * U), Math.max(14 * U, m.y), m.colour);
      spoil(m);
      return false;
    }
    if (landed(m)) {
      spoil(m);
      return false;
    }
    falling = falling.filter((q) => {
      if (!near(q.x, q.y, m.x, m.y, 15 * U)) return true;
      spoil(q);
      say("burst", q.x, q.y, q.colour);
      return false;
    });
    for (const q of ships.slice()) {
      if (m.through.includes(q.id) || !near(q.x, q.y, m.x, m.y, (VOLLEY_SHIP_R[q.kind] + volleyMissileR(m)) * U)) continue;
      if (strike(m, q)) return false;
      m.through = [...m.through, q.id];
    }
    return true;
  });
  if (!domes.some(Boolean)) return finish(2);
  if (s.tick >= RUN) return finish(!ships.length && s.wave >= s.plan.waves.length - 1 ? 1 : 3);
  return done();
}

/* ================================ Scoring ================================ */

export const VOLLEY_RETURN_MAX = 100;
export const VOLLEY_SHIPS_MAX = 60;
export const VOLLEY_FULL_MAX = 20;
export const VOLLEY_CITY_MAX = 20;

export const VOLLEY_STD_SPEC: StdSpec = {
  field: "senderRev",
  rev: 3,
  parts: [
    { key: "core", label: "To sender", max: VOLLEY_RETURN_MAX, how: "an even share for every ship you sink with its own missile" },
    { key: "ships", label: "Ships", max: VOLLEY_SHIPS_MAX, how: "an even share for every ship you sink, whoever's missile did it" },
    { key: "full", label: "Full house", max: VOLLEY_FULL_MAX, how: "10 each for a volley of three or more all sent home from one hold, up to two" },
    { key: "city", label: "City", max: VOLLEY_CITY_MAX, how: "clear every wave with every dome whole for all of it; a crack costs a sixth and a lost dome a third" },
  ],
};

export function volleyStdParts(s: VolleyState): StdPart[] {
  const n = s.plan.ships;
  const won = s.ended === 1;
  const need = VOLLEY_LEVELS[s.level].full;
  return [
    stdPart(VOLLEY_STD_SPEC, "core", stdLine(VOLLEY_RETURN_MAX, s.returned, n), `${s.returned} of ${n}`),
    stdPart(VOLLEY_STD_SPEC, "ships", stdLine(VOLLEY_SHIPS_MAX, s.sunk, n), `${s.sunk} of ${n}`),
    stdPart(VOLLEY_STD_SPEC, "full", stdLine(VOLLEY_FULL_MAX, s.full, need), `${s.full}`),
    stdPart(VOLLEY_STD_SPEC, "city", won ? stdLine(VOLLEY_CITY_MAX, s.domes.reduce((a, d) => a + d, 0), 3 * DOME_HITS) : 0, won ? `${s.domes.filter(Boolean).length} of 3 domes` : "not cleared"),
  ];
}
export const volleyScore = (s: VolleyState): number => stdScore(volleyStdParts(s), Boolean(s.acted));
export const volleyPartsSum = (s: VolleyState): number => stdSum(volleyStdParts(s));

export function volleyChecksum(s: VolleyState): number {
  const flying = (m: VolleyMissile): number[] => [m.id, m.x, m.y, m.angle, m.speed];
  return hashInts([
    s.tick, s.clock, s.wave, s.gap, s.cool, s.slow, s.fired, s.quiet, ...s.domes, s.sunk, s.returned, s.full, s.best, s.blinks, s.lifts, s.ended, s.acted, s.nextId,
    ...(s.well ? [s.well.x, s.well.y, s.well.dir, s.well.strain, s.well.off] : [-1]),
    ...(s.press ? [s.press.x, s.press.y, s.press.dx, s.press.dy] : [-1]),
    ...s.ships.flatMap((q) => [q.id, q.x, q.y, q.hp, q.armour]),
    ...s.falling.flatMap(flying),
    ...s.held.flatMap((m) => [m.id, m.th, m.om, m.swept, m.r]),
    ...s.shots.flatMap(flying),
  ]);
}
