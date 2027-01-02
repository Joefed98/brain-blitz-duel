/**
 * The computer players of Swerve's race (swerveRev 6): they fly through the real controls, one thumb on the stick and one on the
 * engine, and see only the course ahead. `prove` searches for the fastest run it can find (the deal's proved best); `fly` plans a
 * short way ahead, commits, and slips the way a person does. docs/arcade-standard/swerve.md "swerveRev 6".
 */
import { rngStep, rngValue } from "../../src/lib/arcade/engine";
import {
  svrCourse,
  svrNear,
  SVR_RIDGE,
  SVR_SLOT,
  type SvrCourse,
  type SvrLevel,
  type SvrRev,
} from "../../src/lib/arcade/swerveRaceCourse";
import {
  svrAhead,
  svrNearest,
  svrClone,
  svrHop,
  svrInit,
  svrStep,
  SVR_BOOST,
  SVR_FLIP,
  svrFly,
  SVR_ROLL_LEFT,
  SVR_ROLL_RIGHT,
  SVR_RUN_TICKS,
  type SvrState,
} from "../../src/lib/arcade/swerveRace";

export interface Ev {
  t: number;
  k: 1;
  a: number;
  b: number;
  c: number;
  d: 0;
}
/** What a pilot may do. */
export interface Skills {
  burn: boolean;
  roll: boolean;
  flip: boolean;
  boost: boolean;
}
export const ALL: Skills = { burn: true, roll: true, flip: true, boost: true };

interface Intent {
  eng: number;
  /** Metres ahead to aim at; 0 = hands off. */ aim: number;
  ox: number;
  oy: number;
  flick: number;
  gain: number;
  way: number;
}
type Node = { s: SvrState; v: number; prev: Node | null; ev: Ev[]; it: Intent };

const Q = 65536;
/** The stick that holds the nose `ang` degrees from the course at a share of the full lean. */
const curve = (share: number): number => {
  const f = Math.max(0, Math.min(1, share));
  return (-0.45 + Math.sqrt(0.2025 + 2.2 * f)) / 1.1;
};

export interface Slip {
  rng: number;
  /** Aim error now, on the screen (−1 to 1 of the stick). */ ex: number;
  ey: number;
}

/** The stick for an intent: the way to the point it aims at, seen on the screen. */
function stick(C: SvrCourse, s: SvrState, it: Intent, slip?: Slip): [number, number] {
  let a = 0,
    b = 0;
  if (it.aim) {
    const p = svrAhead(C, s, it.aim, it.way >= 0 ? it.way : s.way),
      fx = s.fx,
      fy = s.fy,
      fz = s.fz;
    const rx = (s.uy * fz - s.uz * fy) / Q,
      ry = (s.uz * fx - s.ux * fz) / Q,
      rz = (s.ux * fy - s.uy * fx) / Q;
    let x = p[0] - s.x / 256 + ((rx * it.ox + s.ux * it.oy) * 256) / Q,
      y = p[1] - s.y / 256 + ((ry * it.ox + s.uy * it.oy) * 256) / Q,
      z = p[2] - s.z / 256 + ((rz * it.ox + s.uz * it.oy) * 256) / Q;
    const l = Math.hypot(x, y, z) || 1;
    x /= l;
    y /= l;
    z /= l;
    const cx = s.cx / Q,
      cy = s.cy / Q,
      cz = s.cz / Q,
      dot = Math.max(-1, Math.min(1, x * cx + y * cy + z * cz)),
      ang = (Math.acos(dot) * 180) / Math.PI;
    let px = x - cx * dot,
      py = y - cy * dot,
      pz = z - cz * dot;
    const m = Math.hypot(px, py, pz) || 1;
    px /= m;
    py /= m;
    pz /= m;
    const sx = (px * rx + py * ry + pz * rz) / Q,
      sy = (px * s.ux + py * s.uy + pz * s.uz) / Q,
      sl = Math.hypot(sx, sy) || 1;
    const share = curve(
      it.eng ? (ang * it.gain) / svrFly(s.svr).leanOn : (ang * 1.06) / svrFly(s.svr).leanOff,
    );
    a = (sx / sl) * share;
    b = (sy / sl) * share;
  }
  if (slip) {
    a += slip.ex;
    b += slip.ey;
  }
  const l = Math.hypot(a, b);
  if (l > 1) {
    a /= l;
    b /= l;
  }
  return [Math.round(a * 32), Math.round(b * 32)];
}

let hands = false,
  fresh = -9;
/**
 * Plans inside `f` as two thumbs on glass can play it, which the intro's recorder needs: a flick out of a drift keeps the drift for nine
 * ticks (LIGHT_MS's rule in swerveRace.tsx), where a key can light the engine on the same tick.
 */
export function withHands<T>(f: () => T): T {
  hands = true;
  try {
    return f();
  } finally {
    hands = false;
  }
}

/** Flies an intent for some ticks on a copy, and keeps the thumbs' log. */
function run(
  C: SvrCourse,
  from: SvrState,
  it: Intent,
  ticks: number,
  slip?: Slip,
): { s: SvrState; ev: Ev[] } {
  const s = svrClone(from),
    ev: Ev[] = [],
    // A thumb just told to come down takes a few ticks to light the engine too.
    late = !hands || s.engine ? 0 : it.flick ? 9 : s.tick < fresh + 4 ? 5 : 0;
  for (let i = 0; i < ticks && !s.done && s.tick < SVR_RUN_TICKS; i++) {
    let e: Ev | null = null;
    if (i % 5 === 0 || (late && i === late)) {
      const [a, b] = stick(C, s, it, slip),
        flick = i === 0 ? it.flick : 0,
        count = flick ? (s.count + 1) & 3 : s.count,
        eng = i < late ? 0 : it.eng,
        c = eng + flick * 2 + count * 16;
      if (a !== s.sa || b !== s.sb || eng !== s.engine || flick)
        e = { t: s.tick + 1, k: 1, a, b, c, d: 0 };
    }
    svrStep(s, e);
    if (e) ev.push(e);
  }
  return { s, ev };
}

const MSU = 65536 / 60;
/** How far a point is from the way ahead of the ship (m), over its next few legs and into the next part. */
function offWay(C: SvrCourse, s: SvrState, x: number, y: number, z: number): number {
  let best = 1e9;
  const part = C.parts[s.part]!,
    w = part.ways[s.way]!,
    j = s.legs[s.way as 0 | 1 | 2];
  for (let i = j; i < Math.min(w.len.length, j + 3); i++)
    best = Math.min(best, svrNearest(w, i, x, y, z).d);
  if (j + 2 >= w.len.length)
    for (const q of C.parts[s.part + 1]?.ways ?? [])
      best = Math.min(best, svrNearest(q, 0, x, y, z).d, svrNearest(q, 1, x, y, z).d);
  return best / 256;
}
/** How good a place is: the way done, what its speed and its boost are worth, and where its course is taking it. */
function value(C: SvrCourse, s: SvrState, care: number): number {
  if (s.done) return C.len / 256 + 400 + (SVR_RUN_TICKS - s.done) * 1.3;
  const v = s.speed / MSU,
    p = svrAhead(C, s, 30 + v * 0.3),
    x = p[0] - s.x / 256,
    y = p[1] - s.y / 256,
    z = p[2] - s.z / 256,
    l = Math.hypot(x, y, z) || 1,
    on = (x * s.cx + y * s.cy + z * s.cz) / (l * Q);
  const n = (x * s.nx + y * s.ny + z * s.nz) / (l * Q);
  // Where it will be in half a second and in one, if it only coasts.
  const at = (t: number): number =>
    offWay(
      C,
      s,
      Math.round((s.x + (s.cx * s.speed * t) / Q) / 256),
      Math.round((s.y + (s.cy * s.speed * t) / Q) / 256),
      Math.round((s.z + (s.cz * s.speed * t) / Q) / 256),
    );
  const o = Math.max(0, s.off / 256 - 12),
    o1 = Math.max(0, at(30) - 12),
    o2 = Math.max(0, at(60) - 22);
  // Rock in the way of that coast: the sooner, the worse.
  let doom = 0;
  if (!s.holdT)
    for (let t = 7; t <= 63 && !doom; t += 7) {
      const far = (s.speed * t) / Q,
        hop = s.flipT > t ? svrHop({ ...s, flipT: s.flipT - t }) / Q : 0;
      const X = Math.round((s.x + s.cx * far + s.hx * hop) / 256),
        Y = Math.round((s.y + s.cy * far + s.hy * hop) / 256),
        Z = Math.round((s.z + s.cz * far + s.hz * hop) / 256);
      for (const k of svrNear(C, X, Y, Z)) {
        const a = X - k.x,
          b = Y - k.y,
          c = Z - k.z,
          d = k.r + care;
        if (a * a + b * b + c * c < d * d) {
          doom = 70 - t;
          break;
        }
      }
    }
  return (
    s.along / 256 -
    doom * 1.6 +
    v * (0.25 + 1.2 * on) +
    (s.surge / MSU) * 1.3 +
    s.charge * 0.05 +
    s.boostT * 0.3 +
    n * 9 -
    o * 0.8 -
    o1 * 0.9 -
    o2 * 0.45 -
    s.crashes * 170 -
    s.holdT * 1.1
  );
}

/** Every intent worth trying from here. */
function choices(C: SvrCourse, s: SvrState, k: Skills, fine: boolean): Intent[] {
  const out: Intent[] = [],
    add = (o: Partial<Intent>) =>
      out.push({ eng: 1, aim: 45, ox: 0, oy: 0, flick: 0, gain: 2.2, way: -1, ...o });
  if (s.holdT > 12) return [{ eng: 1, aim: 0, ox: 0, oy: 0, flick: 0, gain: 1, way: -1 }];
  add({ aim: 28 });
  add({ aim: 48 });
  add({ aim: 80 });
  add({ aim: 46, ox: 7 });
  add({ aim: 46, ox: -7 });
  add({ aim: 46, oy: 7 });
  add({ aim: 46, oy: -7 });
  if (fine) {
    add({ aim: 60, gain: 3.4 });
    add({ aim: 36, ox: 4, oy: 4, gain: 3 });
    add({ aim: 36, ox: -4, oy: -4, gain: 3 });
    add({ aim: 34, ox: 4, oy: -4, gain: 3 });
    add({ aim: 34, ox: -4, oy: 4, gain: 3 });
    add({ aim: 120 });
    add({ aim: 60, ox: 14 });
    add({ aim: 60, ox: -14 });
    add({ aim: 60, oy: 14 });
    add({ aim: 60, oy: -14 });
  }
  if (k.burn) {
    add({ eng: 0, aim: 0 });
    add({ eng: 0, aim: 62 });
    add({ eng: 0, aim: 95 });
    if (fine) {
      add({ eng: 0, aim: 78 });
      add({ eng: 0, aim: 125 });
    }
  }
  const part = C.parts[s.part]!;
  if (s.legs.every((n) => !n))
    part.ways.forEach((_, i) => {
      if (i !== s.way) {
        add({ aim: 50, way: i });
        add({ aim: 80, way: i });
      }
    });
  if (!s.rollT && !s.flipT && !s.next) {
    if (k.roll) {
      add({ aim: 40, flick: SVR_ROLL_LEFT });
      add({ aim: 40, flick: SVR_ROLL_RIGHT });
      if (fine) {
        if (k.burn) add({ eng: 0, aim: 0, flick: SVR_ROLL_LEFT });
        add({ aim: 60, flick: SVR_ROLL_LEFT });
      }
    }
    if (k.flip) {
      add({ aim: 48, flick: SVR_FLIP });
      if (fine && k.burn) add({ eng: 0, aim: 0, flick: SVR_FLIP });
    }
  }
  if (k.boost && s.charge >= svrFly(s.svr).boostFrom && (fine || s.charge > 420)) {
    add({ aim: 48, flick: SVR_BOOST });
    if (fine) add({ aim: 80, flick: SVR_BOOST });
  }
  return out;
}

function beam(
  C: SvrCourse,
  from: SvrState,
  k: Skills,
  opt: { width: number; grain: number; ticks: number; fine: boolean; care?: number },
): { best: Node; steps: number } {
  let front: Node[] = [
      {
        s: from,
        v: 0,
        prev: null,
        ev: [],
        it: { eng: 1, aim: 0, ox: 0, oy: 0, flick: 0, gain: 1, way: -1 },
      },
    ],
    steps = 0,
    best = front[0]!;
  const until = from.tick + opt.ticks;
  while (front[0]!.s.tick < until) {
    const next: Node[] = [];
    let ended: Node | null = null;
    for (const n of front)
      for (const it of choices(C, n.s, k, opt.fine)) {
        const r = run(C, n.s, it, opt.grain);
        steps += opt.grain;
        const node: Node = { s: r.s, v: value(C, r.s, opt.care ?? 340), prev: n, ev: r.ev, it };
        if (r.s.done && (!ended || r.s.done < ended.s.done)) ended = node;
        next.push(node);
      }
    if (ended) return { best: ended, steps };
    next.sort((a, b) => b.v - a.v);
    // Different places and headings, not one place twenty times.
    const kept: Node[] = [],
      seen = new Map<string, number>(),
      busy = [0, 0, 0],
      most = [opt.width, Math.ceil(opt.width * 0.34), Math.ceil(opt.width * 0.3)];
    for (const n of next) {
      const s = n.s,
        g = 3 * 65536,
        key = `${Math.round(s.x / g)},${Math.round(s.y / g)},${Math.round(s.z / g)},${Math.round(s.nx / 14000)},${Math.round(s.ny / 14000)},${Math.round(s.nz / 14000)},${s.rollT > 0 ? 1 : s.flipT > 0 ? 2 : 0}`,
        m = seen.get(key) ?? 0,
        doing = s.rollT > 0 ? 1 : s.flipT > 0 ? 2 : 0;
      // Never all of them in a roll or a flip at once: some keep flying, in case it ends in a rock.
      if (m || busy[doing]! >= most[doing]!) continue;
      busy[doing]!++;
      seen.set(key, 1);
      kept.push(n);
      if (kept.length >= opt.width) break;
    }
    front = kept;
    best = front[0]!;
    if (best.s.tick >= SVR_RUN_TICKS) break;
  }
  return { best, steps };
}
const log = (n: Node): Ev[] => {
  const out: Ev[][] = [];
  for (let q: Node | null = n; q; q = q.prev) out.push(q.ev);
  return out.reverse().flat();
};

/** The fastest run the search can find on a course. */
export function prove(
  seed: number,
  level: SvrLevel,
  width = 24,
  k: Skills = ALL,
  grain = 10,
  rev: SvrRev = 8,
): { events: Ev[]; state: SvrState } {
  const C = svrCourse(seed, level, rev),
    r = beam(C, svrInit(seed, level, SVR_RUN_TICKS, rev), k, {
      width,
      grain,
      ticks: SVR_RUN_TICKS,
      fine: true,
    });
  return { events: log(r.best), state: r.best.s };
}

/** A player: how far ahead it plans, how long it commits, how much its thumbs slip, and how often it uses each skill. */
export interface Player {
  width: number;
  ahead: number;
  commit: number;
  slip: number;
  lapse: number;
  k: Skills;
  late: number;
  fine?: boolean;
  /** The room it keeps from rock (1/256 m past the hull's middle). */ care: number;
}
export function fly(
  seed: number,
  level: SvrLevel,
  p: Player,
  dice: number,
  /** From this state on, and no further than this tick (the intro's recorder flies a race a stretch at a time). */
  part: { from?: SvrState; until?: number } = {},
  rev: SvrRev = part.from?.svr ?? 8,
): { events: Ev[]; state: SvrState } {
  const C = svrCourse(seed, level, rev),
    slip: Slip = { rng: (dice * 7919 + seed) | 0, ex: 0, ey: 0 },
    events: Ev[] = [];
  const roll = (): number => {
    slip.rng = rngStep(slip.rng);
    return (rngValue(slip.rng) % 100000) / 100000;
  };
  const until = part.until ?? SVR_RUN_TICKS;
  fresh = part.from?.tick ?? -9;
  let s = part.from ? svrClone(part.from) : svrInit(seed, level, SVR_RUN_TICKS, rev),
    lapse = 0,
    held: Intent = { eng: 1, aim: 48, ox: 0, oy: 0, flick: 0, gain: 2, way: -1 };
  while (!s.done && s.tick < until) {
    if (lapse > 0) lapse--;
    else if (roll() < p.lapse) lapse = 1 + Math.floor(roll() * 2);
    let path: Intent[] = [held];
    if (!lapse) {
      const got = beam(C, s, p.k, {
        width: p.width,
        grain: 12,
        ticks: p.ahead,
        fine: !!p.fine,
        care: p.care,
      });
      path = [];
      for (let q: Node | null = got.best; q && q.prev; q = q.prev) path.push(q.it);
      path.reverse();
    }
    const parts = Math.max(1, Math.round(p.commit / 12));
    for (let i = 0; i < parts; i++) {
      const it = path[i] ?? path.at(-1)!;
      slip.ex = slip.ex * 0.6 + (roll() - 0.5) * 2 * p.slip;
      slip.ey = slip.ey * 0.6 + (roll() - 0.5) * 2 * p.slip;
      const late = Math.floor(roll() * (p.late + 1));
      if (late) {
        const r = run(C, s, { ...held, flick: 0 }, late, slip);
        s = r.s;
        events.push(...r.ev);
      }
      const r = run(C, s, it, 12, slip);
      s = r.s;
      events.push(...r.ev);
      held = it;
      if (s.done) break;
    }
  }
  return { events, state: s };
}
export const metres = (s: SvrState): number => Math.round(s.far / 256);
export { SVR_RIDGE, SVR_SLOT };
