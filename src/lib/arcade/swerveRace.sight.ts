/**
 * What lets a player read Swerve's race (2 Jan 2027, docs/arcade-standard/swerve.md "swerveRev 7"; display only). Nothing here is
 * guessed: every line is the sim's own next second and a half, flown on a copy with the thumbs as they are, or as they would be.
 *
 *  - `path`: where the ship is really going if nothing changes. Not where its nose points.
 *  - `burn`: adrift with the nose far enough round, the turn the engine would buy if it were lit now.
 *  - `gate`: the next slot or ridge on this way, whether the path goes through it, and whether a flick now would do it.
 *  - `thin`: the rocks that stand between the eye and any of those, which are drawn thinned out. One the path runs into never is.
 */
import type { ArcadeInputEvent } from "./engine";
import {
  svrBody,
  svrClone,
  svrFly,
  svrStep,
  SVR_FLIP,
  SVR_ROLL_RIGHT,
  type SvrState,
} from "./swerveRace";
import {
  svrCourse,
  svrLevels,
  svrNear,
  SVR_RIDGE,
  SVR_SLOT,
  type SvrCourse,
} from "./swerveRaceCourse";

type V = [number, number, number];
const M = 65536;
const dot = (a: readonly number[], b: readonly number[]): number =>
  a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;

/** How far ahead the lines look (ticks), and how often they keep a point. */
export const SVR_SIGHT = { ahead: 96, every: 3 } as const;

export interface SvrLine {
  /** Where the drawn ship would be, in metres, a point every SVR_SIGHT.every ticks from now. */
  pts: V[];
  /** Its course at the end (unit). */
  end: V;
  /** It runs into rock: in how many ticks, and which rock (its group). */
  hit: { in: number; at: V; rock: number } | null;
  /** A roll or a flip on it was paid. */
  paid: boolean;
  /** The engine caught as a burn on it. */
  burned: boolean;
}
export interface SvrGate {
  kind: typeof SVR_SLOT | typeof SVR_RIDGE;
  at: V;
  /** The leg into it, its level side and its own up (unit). */
  d: V;
  r: V;
  u: V;
  /** How far off along the leg (m). */
  far: number;
  /** The path crosses it inside its frame and runs into nothing before it. */
  lined: boolean;
  /** A flick now takes the ship through it, paid. */
  now: boolean;
}
export interface SvrSight {
  tick: number;
  path: SvrLine | null;
  burn: SvrLine | null;
  gate: SvrGate | null;
  /** The angle between the nose and the course (degrees). */
  off: number;
}

type Hands = Pick<ArcadeInputEvent, "a" | "b" | "c">;
/** The sim's own next ticks with the thumbs held like this (null: as they are). Never touches the state it is given. */
export function svrFlight(
  state: SvrState,
  ticks: number,
  hands: Hands | null = null,
  course: SvrCourse = svrCourse(state.seed, state.level, state.svr),
): SvrLine {
  const s = svrClone(state),
    pts: V[] = [];
  let hit: SvrLine["hit"] = null,
    last: V = [s.x / 256, s.y / 256, s.z / 256],
    paid = false;
  for (let i = 1; i <= ticks && !s.done; i++) {
    const was = s.crashes,
      paidAt = s.paidAt;
    svrStep(s, i === 1 ? hands : null);
    if (s.crashes > was) {
      last = [s.x / 256, s.y / 256, s.z / 256];
      let best = 1e9,
        rock = -1;
      for (const k of svrNear(
        course,
        Math.round(last[0]),
        Math.round(last[1]),
        Math.round(last[2]),
      )) {
        const d = Math.hypot(last[0] - k.x, last[1] - k.y, last[2] - k.z) - k.r;
        if (d < best) {
          best = d;
          rock = k.group;
        }
      }
      hit = { in: i, at: last.map((n) => n / 256) as V, rock };
      pts.push(hit.at);
      break;
    }
    if (s.paidAt !== paidAt) paid = true;
    if (i % SVR_SIGHT.every) continue;
    const hop = s.flipT ? svrBody(s).hop / M : 0;
    pts.push([(s.x + s.hx * hop) / M, (s.y + s.hy * hop) / M, (s.z + s.hz * hop) / M]);
  }
  return { pts, end: [s.cx / M, s.cy / M, s.cz / M], hit, paid, burned: s.burns > state.burns };
}

/** The next slot or ridge ahead on the way the ship is on, no further than `most` metres. */
function gateAhead(c: SvrCourse, s: SvrState, most: number): Omit<SvrGate, "lined" | "now"> | null {
  let part = s.part,
    way = s.way,
    j = s.legs[s.way as 0 | 1 | 2] ?? 0,
    gone = 0;
  for (let n = 0; n < 8 && part < c.parts.length; n++) {
    const w = c.parts[part]!.ways[way] ?? c.parts[part]!.ways[0]!,
      o = w.posts[j + 1]!,
      d: V = [w.dx[j]! / M, w.dy[j]! / M, w.dz[j]! / M];
    const far = n
      ? gone + w.len[j]! / 256
      : dot([o.x / 256 - s.x / M, o.y / 256 - s.y / M, o.z / 256 - s.z / M], d);
    if (far > most) return null;
    if ((o.kind === SVR_SLOT || o.kind === SVR_RIDGE) && far > 1) {
      const l = Math.hypot(d[0], d[2]) || 1,
        r: V = [d[2] / l, 0, -d[0] / l];
      return {
        kind: o.kind,
        at: [o.x / 256, o.y / 256, o.z / 256],
        d,
        r,
        u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]],
        far,
      };
    }
    gone = Math.max(0, far);
    if (j < w.len.length - 1) j++;
    else {
      part++;
      way = 0;
      j = 0;
    }
  }
  return null;
}
/** A frame's half width and height round its place, and how far over the line it stands (m). */
export const svrFrame = (kind: number, slot = 330): { w: number; h: number; up: number } =>
  kind === SVR_SLOT ? { w: slot / 100, h: 8.5, up: 0 } : { w: 13, h: 5, up: 11 };

/** Everything the picture needs to be read, at a state. */
export function svrSight(s: SvrState): SvrSight {
  const c = svrCourse(s.seed, s.level, s.svr),
    F = svrFly(s.svr),
    cos = (s.cx * s.nx + s.cy * s.ny + s.cz * s.nz) / (M * M),
    off = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  if (s.done || s.holdT) return { tick: s.tick, path: null, burn: null, gate: null, off };
  const held = { a: s.sa, b: s.sb },
    path = svrFlight(s, SVR_SIGHT.ahead, null, c);
  // What pressing now buys: only once the engine would catch as a burn, and with the stick let go, so it is the turn and no more.
  const armed = !s.engine && !s.flipT && s.drift >= F.burnDrift - 1 && off >= F.burnFrom,
    bought = armed ? svrFlight(s, SVR_SIGHT.ahead, { a: 0, b: 0, c: 1 | (s.count << 4) }, c) : null,
    // (At the very edge of the angle the nose can slip back under it in that tick: then there is nothing to show.)
    burn = bought?.burned ? bought : null;
  const g = gateAhead(c, s, 190);
  let gate: SvrGate | null = null;
  if (g) {
    const f = svrFrame(g.kind, svrLevels(s.svr)[s.level].slot),
      line = (burn ?? path).pts;
    let lined = false,
      before = [s.x / M, s.y / M, s.z / M] as V;
    for (const p of line) {
      const a = dot([p[0] - g.at[0], p[1] - g.at[1], p[2] - g.at[2]], g.d),
        b = dot([before[0] - g.at[0], before[1] - g.at[1], before[2] - g.at[2]], g.d);
      if (b < 0 && a >= 0) {
        const t = -b / (a - b || 1),
          q = p.map((n, i) => before[i]! + (n - before[i]!) * t - g.at[i]!);
        // A ridge is met on the line under its frame: the flip is what lifts the ship into it.
        lined =
          Math.abs(dot(q, g.r)) < f.w &&
          Math.abs(dot(q, g.u)) < (g.kind === SVR_SLOT ? f.h : f.up + f.h);
        break;
      }
      before = p;
    }
    const v = Math.max(8, (s.speed * 60) / M),
      soon = (g.far / v) * 60;
    let now = false;
    if (soon < 70 && !s.rollT && !s.flipT && !s.next) {
      const act = g.kind === SVR_SLOT ? SVR_ROLL_RIGHT : SVR_FLIP,
        t = svrFlight(
          s,
          Math.min(96, Math.round(soon) + 24),
          { ...held, c: s.engine | (act << 1) | (((s.count + 1) & 3) << 4) },
          c,
        );
      now = t.paid && !t.hit;
    }
    gate = { ...g, lined, now };
  }
  return { tick: s.tick, path, burn, gate, off };
}

/** The rocks that stand between the eye and what has to be seen: the ship, the lines, the gap. */
export function svrInTheWay(
  c: SvrCourse,
  eye: V,
  ship: V,
  sight: SvrSight,
  more: readonly V[] = [],
): Set<number> {
  const see: V[] = [ship, ...more],
    out = new Set<number>(),
    solid = new Set([sight.path?.hit?.rock, sight.burn?.hit?.rock]);
  for (const l of [sight.path, sight.burn])
    l?.pts.forEach((p, i) => {
      if (i % 3 === 1 || i === l.pts.length - 1) see.push(p);
    });
  const g = sight.gate;
  let wall = 1e9;
  if (g) {
    const f = svrFrame(g.kind);
    wall = Math.hypot(g.at[0] - eye[0], g.at[1] - eye[1], g.at[2] - eye[2]) - 30;
    for (const [a, b] of [
      [0, 0],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ] as const)
      see.push(
        [0, 1, 2].map((i) => g.at[i]! + g.r[i]! * f.w * a + g.u[i]! * (f.up + f.h * b)) as V,
      );
  }
  const lines = see.map((p) => {
    const d: V = [p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]],
      l = Math.hypot(...d) || 1;
    return { d: [d[0] / l, d[1] / l, d[2] / l] as V, l };
  });
  const most = Math.max(...lines.map((l) => l.l));
  c.rocks.forEach((k) => {
    if (out.has(k.group) || solid.has(k.group)) return;
    const x = k.x / 256 - eye[0],
      y = k.y / 256 - eye[1],
      z = k.z / 256 - eye[2],
      r = k.r / 256,
      far = x * x + y * y + z * z;
    if (far > (most + r) * (most + r)) return;
    // The gap's own walls stay solid.
    if (
      g &&
      Math.sqrt(far) + r > wall &&
      Math.hypot(k.x / 256 - g.at[0], k.y / 256 - g.at[1], k.z / 256 - g.at[2]) < r + 34
    )
      return;
    for (const { d, l } of lines) {
      const t = x * d[0] + y * d[1] + z * d[2];
      if (t <= 0 || t > l) continue;
      if (far - t * t < r * r) {
        out.add(k.group);
        return;
      }
    }
  });
  return out;
}

/* --------------------------------- eased, so nothing of it snaps ---------------------------------- */

const POINTS = SVR_SIGHT.ahead / SVR_SIGHT.every;
/** What is drawn of a sight: every value follows the sim's answer softly (a tenth of a second), so a line swings and never jumps. */
export interface SvrReading {
  sight: SvrSight | null;
  /** The two lines, as ways from the ship (m), and how far each is shown, 0–1. */
  path: V[];
  burn: V[];
  pathK: number;
  burnK: number;
  /** 0–1: the path ends in rock; the burn's does; the gap is lined up; a flick now takes it. */
  red: number;
  burnRed: number;
  lined: number;
  now: number;
  /** The gap drawn, and how far it is shown. */
  gate: SvrGate | null;
  gateK: number;
  /** Rocks not drawn as they are, by group: how solid each is (1: as ever), and how red. */
  rocks: Map<number, { show: number; red: number }>;
  thin: Set<number>;
  tick: number;
}
export const svrNewReading = (): SvrReading => ({
  sight: null,
  path: [],
  burn: [],
  pathK: 0,
  burnK: 0,
  red: 0,
  burnRed: 0,
  lined: 0,
  now: 0,
  gate: null,
  gateK: 0,
  rocks: new Map(),
  thin: new Set(),
  tick: -99,
});
/** How solid a rock in the way is left: a grain of it, and its rim (the shader and the 2D outline keep that). */
export const SVR_THIN = 0.1;

/** One frame: `state` is the sim's newest, `eye` and `ship` what this frame shows, `dt` in ms. */
export function svrRead(
  R: SvrReading,
  state: SvrState,
  eye: V,
  ship: V,
  dt: number,
  still: boolean,
): void {
  const go = (ms: number): number => (still ? 1 : 1 - Math.exp(-dt / ms)),
    to = (from: number, want: number, ms: number): number => from + (want - from) * go(ms);
  const course = svrCourse(state.seed, state.level, state.svr);
  // Every other tick is enough: what is drawn is eased between.
  if (still || state.tick < R.tick || state.tick >= R.tick + 2) {
    R.tick = state.tick;
    R.sight = svrSight(state);
    R.thin = svrInTheWay(course, eye, ship, R.sight);
  }
  const q = R.sight!,
    b = svrBody(state),
    hop = b.hop / M,
    from: V = [
      (state.x + state.hx * hop) / M,
      (state.y + state.hy * hop) / M,
      (state.z + state.hz * hop) / M,
    ];
  const follow = (had: V[], line: SvrLine, fresh: boolean): V[] =>
    Array.from({ length: POINTS }, (_, i) => {
      const p = line.pts[Math.min(i, line.pts.length - 1)] ?? from,
        w: V = [p[0] - from[0], p[1] - from[1], p[2] - from[2]],
        h = had[i];
      if (!h || fresh) return w;
      const k = go(85);
      return [h[0] + (w[0] - h[0]) * k, h[1] + (w[1] - h[1]) * k, h[2] + (w[2] - h[2]) * k];
    });
  if (q.path) R.path = follow(R.path, q.path, R.pathK < 0.02);
  if (q.burn) R.burn = follow(R.burn, q.burn, R.burnK < 0.02);
  R.pathK = to(R.pathK, q.path ? 1 : 0, 130);
  R.burnK = to(R.burnK, q.burn ? 1 : 0, q.burn ? 90 : 130);
  R.red = to(R.red, q.path?.hit ? 1 : 0, 110);
  R.burnRed = to(R.burnRed, q.burn?.hit ? 1 : 0, 110);
  const same = !!q.gate && !!R.gate && q.gate.at.every((n, i) => n === R.gate!.at[i]);
  if (q.gate && (same || R.gateK < 0.03)) R.gate = q.gate;
  R.gateK = to(
    R.gateK,
    q.gate && R.gate && q.gate.at.every((n, i) => n === R.gate!.at[i])
      ? Math.max(0, Math.min(1, (190 - q.gate.far) / 45))
      : 0,
    q.gate && same ? 140 : 90,
  );
  R.lined = to(R.lined, same && q.gate!.lined ? 1 : 0, 100);
  R.now = to(R.now, same && q.gate!.now ? 1 : 0, 70);
  // The rocks: thin quickly, come back slowly, so nothing flickers as the lines sweep.
  const solid = new Set([q.path?.hit?.rock, q.burn?.hit?.rock]),
    // Red only for the one the ship really is on its way into, the redder the sooner.
    hits = new Map<number | undefined, number>();
  if (q.path?.hit)
    hits.set(q.path.hit.rock, 0.25 + 0.75 * Math.max(0, Math.min(1, (80 - q.path.hit.in) / 50)));
  if (state.holdT) hits.set(struck(course, state), 1);
  for (const i of [...R.thin, ...hits.keys()])
    if (i !== undefined && i >= 0 && !R.rocks.has(i)) R.rocks.set(i, { show: 1, red: 0 });
  for (const [i, k] of R.rocks) {
    const thin = R.thin.has(i) && !solid.has(i) && !hits.has(i);
    k.show = to(k.show, thin ? SVR_THIN : 1, thin ? 110 : 320);
    k.red = to(k.red, hits.get(i) ?? 0, hits.has(i) ? 90 : 260);
    if (k.show > 0.985 && k.red < 0.015 && !thin && !hits.has(i)) R.rocks.delete(i);
  }
}
/** The rock the ship has just hit. */
function struck(c: SvrCourse, s: SvrState): number {
  let best = 1e9,
    at = -1;
  const x = s.kx / 256,
    y = s.ky / 256,
    z = s.kz / 256;
  for (const k of svrNear(c, Math.round(x), Math.round(y), Math.round(z))) {
    const d = Math.hypot(x - k.x, y - k.y, z - k.z) - k.r;
    if (d < best) {
      best = d;
      at = k.group;
    }
  }
  return at;
}
