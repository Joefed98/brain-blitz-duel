/**
 * Return to Sender (27 Dec 2026; docs/arcade-standard/sender.md): a 75-second defence on the arcade engine, born on the arcade
 * scoring standard (`senderRev` 1). `senderRev` 2 (30 Dec 2026) is the same game with a truer hand: a shot let go of on a line that
 * only just passes its own sender is turned onto it, a finger that slips off and back keeps its well, and two shots from one lift that
 * both go home are a double return. `senderRev` 3 (1 Jan 2027) is the game dealt today, one missile at a time: its rules are their own
 * file, senderVolley.ts, and only the way in (the stamps, the game for one, its score and checkpoint) is here. Everything else below
 * is senderRev 1 and 2, as rounds stored on them play. A round keeps the stamp it was dealt with.
 *
 * Ships come over a city of three domes in six waves and fire at it; a dome's glass cracks at the first hit and it comes
 * down at the second. Hold to open a gravity well: a missile that comes within
 * its ring is caught and swings round it, faster and faster, and leaves in a straight line the way it is pointing the moment
 * you lift. A missile you have swung is yours: it hits ships. A ship hit by a missile it fired itself is returned to sender,
 * which is what sinks it outright; another ship's missile only wears it down, and on Hard and Expert armour stops it.
 * Only a shot you let go of counts as returned, and the well stays below the ships, so a missile can't be dragged into one.
 * Hold too long and the well snaps. Let a missile run into the middle of the well and it blows up and takes the well with it.
 *
 * Each ship's shots (when, and at which dome) are dealt with the ship from the seed and the level, so a room's players face the
 * same fire; what they do with it is their own. Whole numbers only: places in 1/256 px, angles in 1/65536 of a turn.
 */
import type { Level } from "@/lib/levels/levels";
import { clampInt, inputRange, rngBelow, rngValue, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { ANG_QUARTER, iatan2, icos, isin, isqrt, TRIG_ONE } from "./trig";
import { SENDER_LEVELS, type SenderLevel, type SenderShipKind } from "./senderLevels";
import { volleyChecksum, volleyInit, volleyPartsSum, volleyScore, volleyStdParts, volleyStep, type VolleyState } from "./senderVolley";

export { SENDER_LEVELS, type SenderLevel, type SenderShipKind } from "./senderLevels";

/** The stamp dealt today, and the first one: rounds dealt on it replay and score exactly as they did. */
export const SENDER_REV = 3;
export const SENDER_REV_SECOND = 2;
export const SENDER_REV_FIRST = 1;
/** The stamps this file's own rules play; and every one. */
export type SenderOldRev = typeof SENDER_REV_SECOND | typeof SENDER_REV_FIRST;
export type SenderRev = typeof SENDER_REV | SenderOldRev;
/** A stored stamp this app can play, or null. */
export const senderRevOf = (v: unknown): SenderRev | null => (v === SENDER_REV || v === SENDER_REV_SECOND || v === SENDER_REV_FIRST ? v : null);

export const SENDER_W = 390;
export const SENDER_H = 780;
export const SENDER_RUN_TICKS = 75 * 60;

/** Each dome is the top half of a circle standing on the ground. */
export const SENDER_DOME_Y = 744;
export const SENDER_DOME_R = 40;
/** A dome's glass cracks at the first hit and comes down at this many. */
export const SENDER_DOME_HITS = 2;
export const senderDomeX = (k: number): number => 75 + k * 120;
/** The ground: a missile that comes down between the domes ends here. */
export const SENDER_GROUND = 744;

/** The well's reach, px, and the middle a missile must not run into. */
export const SENDER_REACH = 100;
export const SENDER_CORE = 13;
/** Where the well may be, px. It stays under the ships: nothing swinging in it can reach one, so every hit is a shot let go of. */
export const SENDER_WELL_LEFT = 10;
export const SENDER_WELL_RIGHT = SENDER_W - 10;
export const SENDER_WELL_TOP = 340;
export const SENDER_WELL_BOTTOM = 690;
/** The most the well moves in a tick while you drag it, px. */
export const SENDER_WELL_SPEED = 7;
/** Ticks before the next well: after a lift, and after it snaps or blows. */
export const SENDER_COOL_LIFT = 4;
export const SENDER_COOL_SNAP = 60;
/** senderRev 2: a finger back within this many ticks of its lift, and this near the well it left, px, still has that well. */
export const SENDER_REGRASP = 8;
export const SENDER_REGRASP_NEAR = 60;
/** How far round a caught missile must swing before it is yours (1/65536 turn; about 69 degrees). */
export const SENDER_YOURS = 12_516;

/** A ship's collision radius, px, and a missile's. */
export const SENDER_SHIP_R: Readonly<Record<SenderShipKind, number>> = { gun: 30, twin: 35, heavy: 35, flag: 62 };
export const SENDER_MISSILE_R = 9;
export const SENDER_HEAVY_MISSILE_R = 12;
/** A ship's own ticks between shots, before the level's pace; and how many it fires at once. */
const FIRE_EVERY: Readonly<Record<SenderShipKind, number>> = { gun: 150, twin: 190, heavy: 170, flag: 150 };
export const SENDER_SALVO: Readonly<Record<SenderShipKind, number>> = { gun: 1, twin: 2, heavy: 1, flag: 3 };
/** Ticks between one wave's last ship and the next wave. */
export const SENDER_WAVE_GAP = 40;
/** The five colours a ship and its missiles share. */
export const SENDER_COLOURS = 5;

export const SENDER_INPUT_HOLD = 1;
export const SENDER_INPUT_LIFT = 2;

const U = 256;

export interface SenderShipPlan {
  kind: SenderShipKind;
  /** The middle of its sway, px, and where it comes to rest. */
  x: number;
  y: number;
  dir: 1 | -1;
  /** Its sway's angle as it arrives. */
  phase: number;
  /** Ticks before its first shot. */
  first: number;
  colour: number;
  /** Its shots' stream: shot n's domes come from this and n alone. */
  aim: number;
}
export interface SenderPlan {
  waves: readonly (readonly SenderShipPlan[])[];
  ships: number;
}
export interface SenderShip {
  id: number;
  kind: SenderShipKind;
  plan: SenderShipPlan;
  /** 1/256 px. */
  x: number;
  y: number;
  angle: number;
  fire: number;
  shots: number;
  /** Hits taken from its own missiles, and from others'. */
  own: number;
  other: number;
  /** The tick it was last hit (0: never). */
  hit: number;
}
export interface SenderMissile {
  id: number;
  /** The ship that fired it, and that ship's colour. */
  from: number;
  colour: number;
  heavy: boolean;
  /** 1/256 px; the angle it points along; 1/256 px a tick. */
  x: number;
  y: number;
  angle: number;
  speed: number;
  speed0: number;
  /** Caught: swinging round the well. */
  caught: boolean;
  /** Which way round (1 or −1), at what distance (1/256 px), the bearing from the well last tick, and how far round so far. */
  side: number;
  ring: number;
  bearing: number;
  swept: number;
  /** Swung far enough to be yours: it hits ships. */
  yours: boolean;
  /** senderRev 2: the tick of the lift that let it go. */
  lift?: number;
  /** senderRev 2: that lift sent it on a line home. */
  home?: boolean;
}
export interface SenderWell {
  /** 1/256 px. */
  x: number;
  y: number;
  /** Where the finger wants it, px. */
  tx: number;
  ty: number;
  /** Ticks held. */
  t: number;
}

/** A moment the drawing and the sounds show; the sim never reads one back. */
export interface SenderMoment {
  t: number;
  k: "well" | "lift" | "snap" | "catch" | "fire" | "wave" | "hit" | "armour" | "sunk" | "double" | "crack" | "dome" | "burst" | "win" | "lost";
  x: number;
  y: number;
  /** The colour of the missile or ship; a wave's or a dome's number; a double return: how many from that lift. */
  n: number;
  /** Sunk: 1 by its own missile. Sunk or hit: the ship's kind. */
  own?: 0 | 1;
  kind?: SenderShipKind;
}

/** A run on any stamp. */
export type SenderAnyState = SenderState | VolleyState;
export const isVolley = (s: SenderAnyState): s is VolleyState => s.rev === SENDER_REV;

export interface SenderState {
  rev: SenderOldRev;
  level: Level;
  plan: SenderPlan;
  tick: number;
  wave: number;
  gap: number;
  ships: readonly SenderShip[];
  missiles: readonly SenderMissile[];
  well: SenderWell | null;
  cool: number;
  /** senderRev 2: the well just let go of (a finger back at once still has it), and how many of a lift's shots have gone home. */
  letGo: { x: number; y: number; t: number; at: number } | null;
  home: readonly { lift: number; n: number }[];
  /** What each dome can still take: whole at 2, cracked at 1, down at 0. */
  domes: readonly number[];
  sunk: number;
  /** Ships sunk by their own missiles. */
  returned: number;
  nextId: number;
  /** 0 running, 1 every wave cleared, 2 the city lost, 3 the clock. */
  ended: 0 | 1 | 2 | 3;
  endTick: number;
  acted: 0 | 1;
  moments: readonly SenderMoment[];
}

export function senderLevelOf(level?: Level | null): Level {
  return level && level in SENDER_LEVELS ? level : "normal";
}

/** The signed way from angle a to angle b, −32768…32767. */
export const angleTo = (a: number, b: number): number => ((b - a + 32768) & 65535) - 32768;

/* ================================ The deal ================================ */

export function senderPlan(seed: number, level: Level): SenderPlan {
  const o = SENDER_LEVELS[level];
  let s = seed | 0;
  const r = (n: number): number => {
    const d = rngBelow(s, n);
    s = d.state;
    return d.value;
  };
  let colour = r(SENDER_COLOURS);
  const waves = o.waves.map((kinds) => {
    const slots = kinds.map((_, i) => i);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = r(i + 1);
      [slots[i], slots[j]] = [slots[j]!, slots[i]!];
    }
    return kinds.map((kind, i): SenderShipPlan => {
      const n = kinds.length;
      const slot = slots[i]!;
      // Two rows, neighbours never in the same one when a wave has three or more, so ships don't sit on each other.
      const row = n >= 3 ? slot % 2 : r(2);
      return {
        kind,
        x: Math.trunc((SENDER_W * (2 * slot + 1)) / (2 * n)),
        y: kind === "flag" ? 160 : 100 + row * 88,
        dir: r(2) === 0 ? -1 : 1,
        phase: r(65536),
        first: 50 + i * 55,
        colour: colour++ % SENDER_COLOURS,
        aim: r(0x7fffffff),
      };
    });
  });
  return { waves, ships: waves.reduce((n, w) => n + w.length, 0) };
}

export function senderInit(seed: number, level: Level = "normal", rev: SenderOldRev = SENDER_REV_FIRST): SenderState {
  return { rev, level, plan: senderPlan(seed, level), tick: 0, wave: -1, gap: 0, ships: [], missiles: [], well: null, cool: 0, letGo: null, home: [], domes: [SENDER_DOME_HITS, SENDER_DOME_HITS, SENDER_DOME_HITS], sunk: 0, returned: 0, nextId: 1, ended: 0, endTick: 0, acted: 0, moments: [] };
}

/* ================================ The sky ================================ */

const SWAY_STEP = 125;
/** How far a ship sways either side of its middle, px. */
export const senderSway = (kind: SenderShipKind): number => (kind === "flag" ? 60 : 34);

/** Where a ship is across the sky at sway angle `angle` (1/256 px). */
export function senderShipX(plan: SenderShipPlan, angle: number): number {
  const x = plan.x * U + plan.dir * Math.trunc((isin(angle) * senderSway(plan.kind) * U) / TRIG_ONE);
  return clampInt(x, 34 * U, (SENDER_W - 34) * U);
}

/** One tick of a missile round the well at (wx, wy), 1/256 px. True when it has run into the middle. */
export function senderSwing(m: SenderMissile, wx: number, wy: number): boolean {
  const dx = wx - m.x;
  const dy = wy - m.y;
  const d = isqrt(dx * dx + dy * dy);
  const to = iatan2(dy, dx);
  if (!m.caught) {
    m.caught = true;
    const off = isin(angleTo(m.angle, to));
    m.side = off >= 0 ? 1 : -1;
    m.ring = clampInt(Math.trunc((Math.abs(off) * d) / TRIG_ONE), 26 * U, (SENDER_REACH - 18) * U);
    m.bearing = (to + 32768) & 65535;
    m.swept = 0;
  }
  const pull = clampInt(Math.trunc(((d - m.ring) * 11_473) / m.ring), -9387, 9387);
  const want = to - m.side * ANG_QUARTER + m.side * pull;
  const most = Math.trunc((m.speed * 21_903) / m.ring) + 209;
  m.angle = (m.angle + clampInt(angleTo(m.angle, want), -most, most)) & 65535;
  const bearing = (to + 32768) & 65535;
  m.swept += Math.abs(angleTo(m.bearing, bearing));
  m.bearing = bearing;
  if (d > 14 * U) m.speed = Math.min(Math.trunc((m.speed0 * 12) / 5), m.speed + Math.max(1, (m.speed * 85) >> 14));
  if (m.swept > SENDER_YOURS) m.yours = true;
  return d < SENDER_CORE * U;
}

/** One tick's flight the way it points. */
export function senderFly(m: SenderMissile): void {
  m.x += Math.trunc((icos(m.angle) * m.speed) / TRIG_ONE);
  m.y += Math.trunc((isin(m.angle) * m.speed) / TRIG_ONE);
}

const near = (ax: number, ay: number, bx: number, by: number, r: number): boolean => (ax - bx) ** 2 + (ay - by) ** 2 < (r * U) ** 2;
export const senderMissileR = (m: Pick<SenderMissile, "heavy">): number => (m.heavy ? SENDER_HEAVY_MISSILE_R : SENDER_MISSILE_R);

/** Is a finger down at (x, y) px on the next tick back in time for the well it has just let go of (senderRev 2)? */
export function senderRegrasp(s: SenderState, x: number, y: number): boolean {
  const g = s.letGo;
  return s.rev !== SENDER_REV_FIRST && g !== null && s.tick + 1 - g.at <= SENDER_REGRASP && near(g.x, g.y, x * U, y * U, SENDER_REGRASP_NEAR);
}

/** The way a missile would leave for the ship that fired it, if it were let go of now: true when its line, or the send-off, takes it home. */
export interface SenderAim {
  ship: SenderShip;
  angle: number;
  home: boolean;
}
/** How far inside its sender's edge the send-off aims, px. */
const SEND_IN = 8;
/**
 * Where this missile would go, let go of now: straight on, or (senderRev 2) turned onto its own sender when the line passes it by no
 * more than the level's `sendOff`. It leads the ship's sway, since both are known. Null when its sender is gone.
 */
export function senderAim(ships: readonly SenderShip[], m: SenderMissile, level: Level, rev: SenderOldRev): SenderAim | null {
  const q = ships.find((v) => v.id === m.from);
  if (!q) return null;
  const y = q.plan.y * U;
  let x = q.x;
  let d = 0;
  for (let i = 0; i < 3; i++) {
    d = isqrt((x - m.x) ** 2 + (y - m.y) ** 2);
    x = senderShipX(q.plan, (q.angle + SWAY_STEP * Math.trunc(d / m.speed)) & 65535);
  }
  const off = angleTo(m.angle, iatan2(y - m.y, x - m.x));
  const half = iatan2((SENDER_SHIP_R[q.kind] + senderMissileR(m) - SEND_IN) * U, d);
  const past = Math.abs(off) - half;
  if (past <= 0) return { ship: q, angle: m.angle, home: true };
  if (rev === SENDER_REV_FIRST || past > SENDER_LEVELS[level].sendOff) return { ship: q, angle: m.angle, home: false };
  return { ship: q, angle: (m.angle + (off > 0 ? past : -past)) & 65535, home: true };
}

const MOMENT_TICKS = 120;

export function senderStep(state: SenderState, input: ArcadeInputEvent | null): SenderState {
  if (state.ended) return state;
  const o = SENDER_LEVELS[state.level];
  const s: SenderState = { ...state, tick: state.tick + 1 };
  let moments = state.moments;
  while (moments.length && moments[0]!.t < s.tick - MOMENT_TICKS) moments = moments.slice(1);
  let own = false;
  const say = (k: SenderMoment["k"], x: number, y: number, n = 0, more?: Partial<SenderMoment>) => {
    if (!own) moments = moments.slice();
    own = true;
    (moments as SenderMoment[]).push({ t: s.tick, k, x, y, n, ...more });
  };

  /* The well. */
  const first = s.rev === SENDER_REV_FIRST;
  let released = false;
  let regrasped = false;
  if (s.cool) s.cool--;
  if (input && input.k === SENDER_INPUT_HOLD) {
    const tx = clampInt(input.a, SENDER_WELL_LEFT, SENDER_WELL_RIGHT);
    const ty = clampInt(input.b, SENDER_WELL_TOP, SENDER_WELL_BOTTOM);
    if (s.well) s.well = { ...s.well, tx, ty };
    else if (senderRegrasp(state, tx, ty)) {
      // The finger only slipped: the same well, with the time it had left.
      s.well = { x: tx * U, y: ty * U, tx, ty, t: state.letGo!.t };
      s.cool = 0;
      s.letGo = null;
      regrasped = true;
    }
    else if (!s.cool) {
      s.well = { x: tx * U, y: ty * U, tx, ty, t: 0 };
      s.acted = 1;
      say("well", tx * U, ty * U);
    }
  } else if (input && input.k === SENDER_INPUT_LIFT && s.well) {
    say("lift", s.well.x, s.well.y, state.missiles.filter((m) => m.caught).length);
    if (!first) {
      released = true;
      s.letGo = { x: s.well.x, y: s.well.y, t: s.well.t, at: s.tick };
    }
    s.well = null;
    s.cool = SENDER_COOL_LIFT;
  }
  if (s.well) {
    const w = { ...s.well, t: s.well.t + 1 };
    const dx = w.tx * U - w.x;
    const dy = w.ty * U - w.y;
    const d = isqrt(dx * dx + dy * dy);
    const go = SENDER_WELL_SPEED * U;
    w.x = d <= go ? w.tx * U : w.x + Math.trunc((dx * go) / d);
    w.y = d <= go ? w.ty * U : w.y + Math.trunc((dy * go) / d);
    s.well = w;
    if (w.t > o.hold) {
      say("snap", w.x, w.y);
      s.well = null;
      s.cool = SENDER_COOL_SNAP;
    }
  }

  /* The waves. */
  if (!s.ships.length) {
    if (s.wave >= state.plan.waves.length - 1) {
      s.ended = 1;
      s.endTick = s.tick;
      say("win", (SENDER_W / 2) * U, 200 * U);
      s.moments = moments;
      return s;
    }
    s.gap++;
    if (s.gap > SENDER_WAVE_GAP) {
      s.gap = 0;
      s.wave++;
      say("wave", (SENDER_W / 2) * U, 200 * U, s.wave);
      s.ships = state.plan.waves[s.wave]!.map((plan, i) => ({ id: s.nextId + i, kind: plan.kind, plan, x: senderShipX(plan, plan.phase), y: -70 * U, angle: plan.phase, fire: plan.first, shots: 0, own: 0, other: 0, hit: 0 }));
      s.nextId += s.ships.length;
    }
  }

  /* The ships sway and fire. */
  const missiles: SenderMissile[] = state.missiles.map((m) => ({ ...m }));
  const ships: SenderShip[] = s.ships.map((q) => {
    const n: SenderShip = { ...q, angle: (q.angle + SWAY_STEP) & 65535, fire: q.fire - 1 };
    n.x = senderShipX(q.plan, n.angle);
    n.y += Math.trunc((q.plan.y * U - q.y) / 20);
    if (n.fire > 0) return n;
    const salvo = SENDER_SALVO[n.kind];
    if (missiles.length + salvo > o.most + (n.kind === "flag" ? 2 : 0)) {
      n.fire = 12;
      return n;
    }
    for (let k = 0; k < salvo; k++) {
      // It aims at the glass, not the ground. Shot n's dome is the ship's own; a dome already lost passes its shots to the next one standing.
      let dome = rngValue((n.plan.aim + Math.imul(n.shots * 3 + k + 1, 0x6d2b79f5)) | 0) % 3;
      while (!s.domes[dome]) dome = (dome + 1) % 3;
      const x = n.x + (2 * k - (salvo - 1)) * 13 * U;
      const y = n.y + (SENDER_SHIP_R[n.kind] - 4) * U;
      const speed = n.kind === "heavy" ? Math.trunc((o.speed * 18) / 25) : o.speed;
      missiles.push({
        id: s.nextId++, from: n.id, colour: n.plan.colour, heavy: n.kind === "heavy", x, y, angle: iatan2((SENDER_DOME_Y - 14) * U - y, senderDomeX(dome) * U - x), speed, speed0: speed,
        caught: false, side: 1, ring: 0, bearing: 0, swept: 0, yours: false,
      });
      say("fire", x, y, n.plan.colour);
    }
    n.shots++;
    n.fire = Math.trunc((FIRE_EVERY[n.kind] * o.pace) / 100);
    return n;
  });

  /* The missiles. */
  if (released)
    for (const m of missiles) {
      if (!m.caught || !m.yours) continue;
      const aim = senderAim(ships, m, state.level, s.rev);
      m.angle = aim?.angle ?? m.angle;
      m.home = aim?.home ?? false;
      m.lift = s.tick;
    }
  const gone = new Set<number>();
  const downed = new Set<number>();
  for (const m of missiles) {
    const w = s.well;
    if (w && (m.caught || near(w.x, w.y, m.x, m.y, SENDER_REACH))) {
      const fresh = !m.caught;
      const swung = m.swept;
      const into = senderSwing(m, w.x, w.y);
      // Back in the same well, a missile keeps the swing it had.
      if (fresh && regrasped) m.swept = swung;
      else if (fresh) say("catch", m.x, m.y, m.colour);
      if (into) {
        gone.add(m.id);
        say("burst", m.x, m.y, m.colour);
        s.well = null;
        s.cool = SENDER_COOL_SNAP;
        continue;
      }
    } else if (m.caught) m.caught = false;
    senderFly(m);
    if (m.x < -30 * U || m.x > (SENDER_W + 30) * U || m.y < -40 * U) {
      gone.add(m.id);
      continue;
    }
    if (m.yours) {
      for (const q of ships) {
        if (downed.has(q.id) || !near(q.x, q.y, m.x, m.y, SENDER_SHIP_R[q.kind] + senderMissileR(m))) continue;
        gone.add(m.id);
        // Only a shot let go of goes back to its sender: one still swinging in the well wears a ship down like anyone else's.
        const mine = q.id === m.from && !m.caught;
        if (mine) q.own++;
        else if (o.other[q.kind] > 0) q.other++;
        else {
          say("armour", m.x, m.y, m.colour, { kind: q.kind });
          break;
        }
        q.hit = s.tick;
        // What its own missiles and the others' have done count together: each is its share of what sinks the ship.
        const share = q.own * Math.max(1, o.other[q.kind]) + q.other * o.own[q.kind];
        const needed = o.own[q.kind] * Math.max(1, o.other[q.kind]);
        if (mine && m.lift) {
          // How many of that lift's shots have gone home. A ship that goes down with a second one right behind takes them both.
          const was = s.home.find((h) => h.lift === m.lift)?.n ?? 0;
          const behind = share >= needed ? missiles.filter((p) => p !== m && !gone.has(p.id) && p.lift === m.lift && p.home && p.from === q.id).length : 0;
          const n = was + 1 + behind;
          s.home = [...s.home.filter((h) => h.lift !== m.lift).slice(-3), { lift: m.lift, n }];
          if (n > 1) say("double", q.x, q.y, n);
        }
        if (share >= needed) {
          downed.add(q.id);
          s.sunk++;
          if (mine) s.returned++;
          say("sunk", q.x, q.y, q.plan.colour, { own: mine ? 1 : 0, kind: q.kind });
        } else say("hit", m.x, m.y, m.colour, { own: mine ? 1 : 0, kind: q.kind });
        break;
      }
      if (gone.has(m.id)) continue;
    }
    for (let k = 0; k < 3; k++) {
      if (!s.domes[k] || !near(senderDomeX(k) * U, SENDER_DOME_Y * U, m.x, m.y, SENDER_DOME_R + senderMissileR(m))) continue;
      gone.add(m.id);
      s.domes = s.domes.map((d, i) => (i === k ? d - 1 : d));
      say(s.domes[k] ? "crack" : "dome", senderDomeX(k) * U, SENDER_DOME_Y * U, k);
      break;
    }
    if (!gone.has(m.id) && m.y > SENDER_GROUND * U) {
      gone.add(m.id);
      say("burst", m.x, m.y, m.colour);
    }
  }
  // Two missiles that meet, one of them yours, take each other out; two let go of together never do (senderRev 2).
  for (let a = 0; a < missiles.length; a++) {
    const p = missiles[a]!;
    if (gone.has(p.id)) continue;
    for (let b = a + 1; b < missiles.length; b++) {
      const q = missiles[b]!;
      if (gone.has(q.id) || !(p.yours || q.yours) || (p.lift && p.lift === q.lift && !p.caught && !q.caught) || !near(p.x, p.y, q.x, q.y, 12)) continue;
      gone.add(p.id);
      gone.add(q.id);
      say("burst", p.x, p.y, p.colour);
      break;
    }
  }
  s.missiles = gone.size ? missiles.filter((m) => !gone.has(m.id)) : missiles;
  s.ships = downed.size ? ships.filter((q) => !downed.has(q.id)) : ships;
  if (!s.domes.some(Boolean)) {
    s.ended = 2;
    s.endTick = s.tick;
    say("lost", (SENDER_W / 2) * U, SENDER_DOME_Y * U);
  } else if (s.tick >= SENDER_RUN_TICKS) {
    s.ended = 3;
    s.endTick = s.tick;
  }
  s.moments = moments;
  return s;
}

/* ================================ Scoring ================================ */

export const SENDER_SHIPS_MAX = 130;
export const SENDER_RETURN_MAX = 50;
export const SENDER_CITY_MAX = 20;

/** senderRev 1 and 2's parts. What is dealt today pays by VOLLEY_STD_SPEC (senderVolley.ts). */
export const SENDER_STD_SPEC: StdSpec = {
  field: "senderRev",
  rev: SENDER_REV_SECOND,
  parts: [
    { key: "core", label: "Ships", max: SENDER_SHIPS_MAX, how: "an even share for every ship you sink" },
    { key: "sender", label: "To sender", max: SENDER_RETURN_MAX, how: "an even share for every ship finished off by a missile it fired itself, once you have let go of it" },
    { key: "city", label: "City", max: SENDER_CITY_MAX, how: "clear all six waves with every dome whole for all of it; a crack costs a sixth and a lost dome a third" },
  ],
};

/** Domes still standing, and what the city can still take in all (six when nothing has touched it). */
export const senderDomesUp = (domes: readonly number[]): number => domes.filter(Boolean).length;
export const senderCity = (domes: readonly number[]): number => domes.reduce((a, d) => a + d, 0);
export const SENDER_CITY_HITS = 3 * SENDER_DOME_HITS;

export function senderStdParts(state: SenderAnyState): StdPart[] | null {
  if (!state || !senderRevOf(state.rev)) return null;
  if (isVolley(state)) return volleyStdParts(state);
  const up = senderDomesUp(state.domes);
  const done = state.ended === 1;
  return [
    stdPart(SENDER_STD_SPEC, "core", stdLine(SENDER_SHIPS_MAX, state.sunk, state.plan.ships), `${state.sunk} of ${state.plan.ships}`),
    stdPart(SENDER_STD_SPEC, "sender", stdLine(SENDER_RETURN_MAX, state.returned, state.plan.ships), `${state.returned} of ${state.plan.ships}`),
    stdPart(SENDER_STD_SPEC, "city", done ? stdLine(SENDER_CITY_MAX, senderCity(state.domes), SENDER_CITY_HITS) : 0, done ? `${up} of 3 domes` : "not cleared"),
  ];
}
export const senderScore = (state: SenderAnyState): number => (isVolley(state) ? volleyScore(state) : stdScore(senderStdParts(state) ?? [], Boolean(state.acted)));
/** The parts' sum before the at-least-1 rule (the live figure). */
export const senderPartsSum = (state: SenderAnyState): number => (isVolley(state) ? volleyPartsSum(state) : stdSum(senderStdParts(state) ?? []));

/* ============================== Checkpoints and game ============================== */

export const SENDER_CHECKPOINT_INTERVAL = 300;
export const SENDER_CHECKPOINT_KEYS = ["tick", "sunk", "ended", "checksum"] as const;
export interface SenderCheckpoint {
  tick: number;
  sunk: number;
  ended: number;
  checksum: number;
}
export function senderChecksum(s: SenderAnyState): number {
  if (isVolley(s)) return volleyChecksum(s);
  return hashInts([
    s.tick, s.wave, s.gap, s.cool, ...s.domes, s.sunk, s.returned, s.ended, s.acted, s.nextId,
    ...(s.well ? [s.well.x, s.well.y, s.well.t] : [-1]),
    ...s.ships.flatMap((q) => [q.id, q.x, q.y, q.fire, q.own, q.other]),
    ...s.missiles.flatMap((m) => [m.id, m.x, m.y, m.angle, m.speed, m.swept]),
  ]);
}
export const senderCheckpoint = (s: SenderAnyState): SenderCheckpoint => ({ tick: s.tick, sunk: s.sunk, ended: s.ended, checksum: senderChecksum(s) });

export const SENDER_INPUT_RANGES = [inputRange(SENDER_INPUT_HOLD, [0, SENDER_W], [0, SENDER_H]), inputRange(SENDER_INPUT_LIFT, [0, 0], [0, 0])] as const;

/** senderRev 3 adds one thing a lift can say: the thumb has been off too long to be a blink (SENDER_LIFT_GONE). */
export const SENDER_VOLLEY_RANGES = [inputRange(SENDER_INPUT_HOLD, [0, SENDER_W], [0, SENDER_H]), inputRange(SENDER_INPUT_LIFT, [0, 1], [0, 0])] as const;

const volleyGames = new Map<Level, ArcadeGame<VolleyState, ArcadeInputEvent | null>>();
/** senderRev 3 at a level (Normal when absent). */
export function senderVolleyGameFor(levelName?: Level | null): ArcadeGame<VolleyState, ArcadeInputEvent | null> {
  const level = senderLevelOf(levelName);
  let g = volleyGames.get(level);
  if (!g) {
    g = { key: "sender", runTicks: SENDER_RUN_TICKS, init: (seed) => volleyInit(seed, level), step: volleyStep, isOver: (s) => s.ended !== 0, score: volleyScore, draw: () => {}, inputRanges: SENDER_VOLLEY_RANGES };
    volleyGames.set(level, g);
  }
  return g;
}

const games = new Map<string, ArcadeGame<SenderState, ArcadeInputEvent | null>>();
/** Return to Sender at a level (Normal when absent) on a stamp (the first when absent): what the phone plays and the server replays. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- either stamp's game; the overloads below name the state.
type AnySender = ArcadeGame<any, ArcadeInputEvent | null>;
export function senderGameFor(levelName?: Level | null, rev?: SenderOldRev): ArcadeGame<SenderState, ArcadeInputEvent | null>;
export function senderGameFor(levelName: Level | null | undefined, rev: SenderRev | undefined): ArcadeGame<SenderAnyState, ArcadeInputEvent | null>;
export function senderGameFor(levelName?: Level | null, rev: SenderRev = SENDER_REV_FIRST): AnySender {
  if (rev === SENDER_REV) return senderVolleyGameFor(levelName) as AnySender;
  const level = senderLevelOf(levelName);
  const key = `${level}:${rev}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "sender", runTicks: SENDER_RUN_TICKS, init: (seed) => senderInit(seed, level, rev), step: senderStep, isOver: (s) => s.ended !== 0, score: senderScore, draw: () => {}, inputRanges: SENDER_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const senderGame = senderGameFor("normal");
