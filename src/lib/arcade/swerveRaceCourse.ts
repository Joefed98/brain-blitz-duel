/**
 * Swerve's race course (swerveRev 6, 31 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 6"): a stretch of deep space about
 * four and a half kilometres long, dealt whole from the round's seed and level. It is a volume, not a lane: eight formations out
 * of eleven kinds, in a dealt order, each turned, mirrored and sized afresh, most of them with more than one way through.
 *
 * Integers only (CLAUDE.md rule 1). Lengths are 1/256 m (`CM`), angles 65536ths of a turn; x right, y up, z ahead at the start.
 * A rock is one or more chipped balls (a big one and a few lumps in its skin), so what is drawn is what is hit. Nothing here reads a
 * clock or a phone: the same seed and level always give the same course.
 */
import {
  svrLevelOf,
  svrLevels,
  svrRevOf,
  type SvrLevel,
  type SvrLevelSettings,
  type SvrRev,
} from "./swerveRaceLevels";
import { isqrt, rngStep, rngValue } from "./engine";
import { icos, isin } from "./trig";

/** One metre. */
export const CM = 256;

export type SvrPostKind = 0 | 1 | 2 | 3 | 4;
/** What stands at a place on a way: nothing, a great rock on the inside of a bend, a slot to roll through, a ridge to flip over, a ring. */
export const SVR_OPEN = 0;
export const SVR_CORNER = 1;
export const SVR_SLOT = 2;
export const SVR_RIDGE = 3;
export const SVR_RING = 4;

export interface SvrPost {
  x: number;
  y: number;
  z: number;
  kind: SvrPostKind;
}
export interface SvrWay {
  name: string;
  /** From the part's start to its end, both included. */
  posts: SvrPost[];
  /** Each leg's length and direction (Q16), and the way's length. */
  len: number[];
  dx: number[];
  dy: number[];
  dz: number[];
  /** The plane crossed at the end of each leg (Q16, the mean of the legs either side). */
  nx: number[];
  ny: number[];
  nz: number[];
  total: number;
}
export type SvrPartKind =
  | "launch"
  | "arc"
  | "needles"
  | "switchback"
  | "ridge"
  | "well"
  | "ways"
  | "knot"
  | "giant"
  | "hoops"
  | "pillars"
  | "home";
export interface SvrPart {
  kind: SvrPartKind;
  name: string;
  /** The first way is the short one that asks for skill; the rest are longer and easier. */
  ways: SvrWay[];
  /** The part's length for the distance score (its first way's), and the course before it. */
  len: number;
  from: number;
}
export interface SvrRock {
  x: number;
  y: number;
  z: number;
  r: number;
  /** Which of the chipped shapes it is (SVR_CUTS), and how many quarter turns round (0 to 3). */
  cut: number;
  turn: number;
  /** The rock this ball belongs to (a close pass counts once a rock). */
  group: number;
  /** 0 teal, 1 iron (looks only). */
  iron: number;
  part: number;
}
export interface SvrCourse {
  rev: SvrRev;
  seed: number;
  level: SvrLevel;
  parts: SvrPart[];
  rocks: SvrRock[];
  /** The whole race (1/256 m), along the first way of every part. */
  len: number;
  /** Rocks by cell, for the hit test. */
  cells: Map<number, SvrRock[]>;
}

export { svrLevelOf, svrLevels, svrRevOf, type SvrLevel, type SvrLevelSettings, type SvrRev };
export const SVR_LEVEL_NAMES: readonly SvrLevel[] = ["easy", "normal", "hard", "expert"];

const Q = 65536;
const DEG = (d: number): number => Math.round((d * Q) / 360);

/* ----------------------------- the hit test's cells ----------------------------- */

/** A cell's side (1/256 m). Every rock is in each cell it, or the space a ship could touch it from, reaches. */
const CELL = 40 * CM;
const REACH = 9 * CM;
const cellKey = (x: number, y: number, z: number): number =>
  ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
const NONE: SvrRock[] = [];
/** The rocks a ship at this place (1/256 m) could touch or pass close to. */
export const svrNear = (c: SvrCourse, x: number, y: number, z: number): SvrRock[] =>
  c.cells.get(cellKey(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) ?? NONE;

/* ------------------------------ the rocks' shapes ------------------------------- */

/**
 * A rock is a ball with flat faces chipped off it: for each face its direction (Q16) and how far out it lies (Q16 of the
 * radius). The hit test, the drawing in 3D and the drawing in 2D all read these, so a rock is hit where it is seen.
 */
export type SvrCut = readonly (readonly [number, number, number, number])[];
export const SVR_CUTS: readonly SvrCut[] = Array.from({ length: 8 }, (_, k) => {
  let rng = 7919 * (k + 3);
  const draw = (lo: number, hi: number): number => {
      rng = rngStep(rng);
      return lo + (rngValue(rng) % (hi - lo + 1));
    },
    faces: [number, number, number, number][] = [],
    n = 13;
  for (let i = 0; i < n; i++) {
    const y = Math.trunc(((2 * i + 1 - n) * 16384) / n) + draw(-1400, 1400),
      a = i * 25032 + draw(-5000, 5000),
      h = Math.max(-16000, Math.min(16000, y)),
      c = isqrt(16384 * 16384 - h * h);
    faces.push([
      Math.trunc((c * icos(a)) / 4096),
      h * 4,
      Math.trunc((c * isin(a)) / 4096),
      draw(51200, 62200),
    ]);
  }
  return faces;
});
/** A point in a rock's own frame: turned back by its quarter turns. */
const ownX = (k: { turn: number }, x: number, z: number): number =>
  k.turn === 0 ? x : k.turn === 1 ? z : k.turn === 2 ? -x : -z;
const ownZ = (k: { turn: number }, x: number, z: number): number =>
  k.turn === 0 ? z : k.turn === 1 ? -x : k.turn === 2 ? -z : x;
/** How far a point (from the rock's middle, `l` away) stands off its skin (1/256 m; below 0 is inside). */
export function svrSkin(
  k: Pick<SvrRock, "r" | "cut" | "turn">,
  x: number,
  y: number,
  z: number,
  l: number,
): number {
  let d = l - k.r;
  const X = ownX(k, x, z),
    Z = ownZ(k, x, z);
  for (const f of SVR_CUTS[k.cut]!) {
    const g = Math.floor((X * f[0] + y * f[1] + Z * f[2] - k.r * f[3]) / 65536);
    if (g > d) d = g;
  }
  return d;
}
/** How far out a rock's skin is in a direction (Q16 in, 1/256 m out). */
export function svrReach(
  k: Pick<SvrRock, "r" | "cut" | "turn">,
  x: number,
  y: number,
  z: number,
): number {
  let r = k.r;
  const X = ownX(k, x, z),
    Z = ownZ(k, x, z);
  for (const f of SVR_CUTS[k.cut]!) {
    const c = (X * f[0] + y * f[1] + Z * f[2]) / 65536;
    if (c > 0) {
      const g = Math.floor((k.r * f[3]) / c);
      if (g < r) r = g;
    }
  }
  return r;
}

/* --------------------------------- the deal ------------------------------------ */

interface Step {
  /** Sideways, up and ahead, in metres in the part's own heading. */
  a: number;
  b: number;
  c: number;
  kind?: SvrPostKind;
}
interface Plan {
  kind: SvrPartKind;
  name: string;
  ways: { name: string; steps: Step[] }[];
  /** How far the part turns the course (degrees). */
  turn: number;
  /** A great rock in the middle of the part (metres in its heading, and its radius). */
  giants?: { a: number; b: number; c: number; r: number }[];
}

/** What a longer course adds to the seven, in turn: a flip or a roll in a short space, then a burn or a cave. */
const EXTRA: readonly (readonly [SvrPartKind, SvrPartKind])[] = [["needles", "ridge"], ["well", "ways"]];
const NAMES: Record<SvrPartKind, string> = {
  launch: "Launch",
  arc: "The long arc",
  needles: "The needles",
  switchback: "The switchback",
  ridge: "The ridge",
  well: "The well",
  ways: "Three ways",
  knot: "The knot",
  giant: "The giant",
  hoops: "The rings",
  pillars: "The pillars",
  home: "Run home",
};

/**
 * The formations between the launch and the run home: three that ask for a burn, two for a roll, one for a flip and one for flow.
 * swerveRev 8 flies as many as its level says: an eighth is needles or a ridge, a ninth a well or a fork.
 */
function order(draw: (lo: number, hi: number) => number, n = 7): SvrPartKind[] {
  const shuffle = <T>(list: T[]): T[] => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = draw(0, i);
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  };
  const burns: SvrPartKind[] = [
    "switchback",
    ...shuffle<SvrPartKind>(["well", "knot", "well"]).slice(0, 2),
  ];
  const rolls = shuffle<SvrPartKind>(["needles", "ways", "arc", "needles"]).slice(0, 2);
  const flow = shuffle<SvrPartKind>(["giant", "hoops", "pillars", "giant"]).slice(0, 1);
  const list: SvrPartKind[] = [...burns, ...rolls, "ridge", ...flow];
  for (let i = 7; i < n; i++) list.push(EXTRA[(i - 7) % EXTRA.length]![draw(0, 1)]!);
  // No formation twice running.
  for (let tries = 0; tries < 40; tries++) {
    shuffle(list);
    if (list.every((k, i) => !i || k !== list[i - 1])) break;
  }
  return list;
}

function build(seed: number, level: SvrLevel, rev: SvrRev): SvrCourse {
  const L = svrLevels(rev)[level];
  let rng = (seed ^ 0x5e7e6) | 0;
  /** A whole number from lo to hi, both included. */
  const draw = (lo: number, hi: number): number => {
    rng = rngStep(rng);
    return lo + (rngValue(rng) % (hi - lo + 1));
  };
  const sign = (): number => (draw(0, 1) ? 1 : -1);
  const K = (m: number): number => Math.round((m * L.sharp) / 100);

  const plan = (kind: SvrPartKind, heading: number): Plan => {
    const s = sign(),
      v = sign(),
      name = NAMES[kind];
    const st = (a: number, b: number, c: number, k?: SvrPostKind): Step => ({
      a,
      b,
      c,
      ...(k ? { kind: k } : {}),
    });
    /** Closes a way on the first one's end: its last step is whatever is left. */
    const close = (first: Step[], steps: Step[]): Step[] => {
      const sum = (list: Step[], q: "a" | "b" | "c") => list.reduce((n, o) => n + o[q], 0);
      return [
        ...steps,
        st(
          sum(first, "a") - sum(steps, "a"),
          sum(first, "b") - sum(steps, "b"),
          sum(first, "c") - sum(steps, "c"),
        ),
      ];
    };
    switch (kind) {
      case "launch":
        return {
          kind,
          name,
          turn: 0,
          ways: [
            {
              name: "ahead",
              steps: [
                st(0, 0, 110),
                st(s * draw(8, 15), v * draw(5, 12), 105),
                st(-s * draw(8, 15), -v * draw(4, 10), 100),
              ],
            },
          ],
        };
      case "home":
        return {
          kind,
          name,
          turn: 0,
          ways: [
            {
              name: "home",
              steps: [
                st(s * draw(8, 14), v * draw(4, 10), 105),
                st(-s * draw(8, 14), -v * draw(4, 10), 100),
                st(0, 0, 95),
              ],
            },
          ],
        };
      case "arc": {
        // Turn with the engine on, round the outside; or cut the inside through two slots.
        const turn = (Math.abs(heading) > 25 ? -Math.sign(heading) : s) * draw(52, 74),
          rise = v * draw(5, 14),
          out: Step[] = [];
        for (let i = 0; i < 4; i++) {
          const g = DEG((turn * (2 * i + 1)) / 8);
          out.push(
            st(Math.round((112 * isin(g)) / 16384), rise, Math.round((112 * icos(g)) / 16384)),
          );
        }
        const sum = out.reduce((o, q) => ({ a: o.a + q.a, b: o.b + q.b, c: o.c + q.c }), {
            a: 0,
            b: 0,
            c: 0,
          }),
          w = -Math.sign(turn) * 9;
        const at = (n: number, side: number): [number, number, number] => [
          Math.round((sum.a * n) / 3) + side,
          Math.round((sum.b * n) / 3),
          Math.round((sum.c * n) / 3),
        ];
        const p = at(1, w),
          q = at(2, w);
        return {
          kind,
          name,
          turn,
          ways: [
            {
              name: "inside",
              steps: [
                st(...p, SVR_SLOT),
                st(q[0] - p[0], q[1] - p[1], q[2] - p[2], SVR_SLOT),
                st(sum.a - q[0], sum.b - q[1], sum.c - q[2]),
              ],
            },
            { name: "outside", steps: out },
          ],
        };
      }
      case "needles": {
        const first: Step[] = [st(0, 0, 70)];
        for (let i = 0; i < L.needles; i++)
          first.push(
            st(
              (i % 2 ? -1 : 1) * s * draw(8, 20),
              (draw(0, 1) ? 1 : -1) * draw(2, 9),
              draw(86, 104),
              SVR_SLOT,
            ),
          );
        first.push(st(0, 0, 80));
        const run = first.reduce((n, o) => n + o.c, 0),
          wide = -s * draw(48, 58);
        return {
          kind,
          name,
          turn: 0,
          ways: [
            { name: "through", steps: first },
            {
              name: "round",
              steps: close(first, [
                st(wide, v * 26, Math.round(run * 0.3)),
                st(0, 0, Math.round(run * 0.34)),
              ]),
            },
          ],
        };
      }
      case "switchback": {
        // Corners too sharp for the engine alone, in a plane that is level, leaning or steep.
        const lean = DEG(draw(-46, 46)),
          ca = icos(lean),
          sa = isin(lean),
          steps: Step[] = [st(0, 0, 115)];
        const side = (m: number, c: number, k?: SvrPostKind): Step =>
          st(Math.round((m * ca) / 16384), Math.round((m * sa) / 16384), c, k);
        let e = s;
        for (let i = 0; i < L.bends; i++) {
          steps.push(side(e * K(draw(100, 122)), draw(50, 66), SVR_CORNER));
          if (i < L.bends - 1) steps.push(side(-e * draw(0, 12), draw(112, 136), SVR_CORNER));
          e = -e;
        }
        steps.push(side(0, 90));
        return { kind, name, turn: 0, ways: [{ name: "the corners", steps }] };
      }
      case "ridge": {
        const first: Step[] = [st(0, 0, 95)];
        for (let i = 0; i < L.ridges; i++)
          first.push(st(s * draw(0, 8), draw(-3, 6), i ? draw(96, 112) : 40, SVR_RIDGE));
        first.push(st(0, 0, 85));
        const run = first.reduce((n, o) => n + o.c, 0);
        return {
          kind,
          name,
          turn: 0,
          ways: [
            { name: "over", steps: first },
            {
              name: "round the end",
              steps: close(first, [
                st(s * 56, 6, Math.round(run * 0.34)),
                st(s * 6, -4, Math.round(run * 0.3)),
              ]),
            },
          ],
        };
      }
      case "well": {
        // Straight down (or up) between great rocks, and out at the bottom.
        const first = [
          st(s * 8, v * -34, 95),
          st(s * draw(0, 10), v * -K(112), 52, SVR_CORNER),
          st(-s * draw(6, 18), v * -K(96), 50),
          st(0, v * -14, 115, SVR_CORNER),
        ];
        return {
          kind,
          name: v > 0 ? name : "The climb",
          turn: 0,
          ways: [
            { name: v > 0 ? "straight down" : "straight up", steps: first },
            {
              name: "the slope",
              steps: close(first, [
                st(s * 62, v * -70, 84),
                st(s * 20, v * -78, 88),
                st(-s * 70, v * -78, 84),
              ]),
            },
          ],
        };
      }
      case "ways": {
        const first = [
          st(0, v * -26, 100),
          st(-s * 12, v * -8, 82, SVR_SLOT),
          st(s * 14, v * 6, 90, SVR_SLOT),
          st(-s * 2, v * 28, 108),
        ];
        return {
          kind,
          name,
          turn: 0,
          ways: [
            { name: "the cave", steps: first },
            {
              name: "the channel",
              steps: close(first, [
                st(s * 38, 0, 98),
                st(-s * 50, v * 6, 94),
                st(s * 46, v * -6, 94),
              ]),
            },
            {
              name: "over the top",
              steps: close(first, [st(s * 10, v * 62, 100), st(0, v * 20, 90), st(0, v * -18, 95)]),
            },
          ],
        };
      }
      case "knot": {
        const up = v * draw(6, 26);
        return {
          kind,
          name,
          turn: 0,
          ways: [
            {
              name: "the knot",
              steps: [
                st(0, v * 8, 100),
                st(s * K(draw(84, 98)), up, 48, SVR_CORNER),
                st(s * 16, -up, 92, SVR_SLOT),
                st(-s * K(draw(84, 96)), up, 60, SVR_CORNER),
                st(-s * 8, 4, 92, SVR_RIDGE),
                st(s * K(draw(72, 86)), -v * 34, 60, SVR_CORNER),
                st(s * 6, -v * 14, 104, SVR_SLOT),
                st(0, 0, 70),
              ],
            },
          ],
        };
      }
      case "giant": {
        // Two great worlds of rock: hug them, or swing wide. A slot between the second and its moon.
        const r = draw(34, 46),
          r2 = draw(28, 38),
          h = r + 11,
          h2 = r2 + 11;
        const first = [
          st(s * Math.round(h * 0.55), 0, 72),
          st(s * Math.round(h * 0.45), v * 5, 76),
          st(-s * Math.round(h * 0.55), v * -4, 74, SVR_SLOT),
          st(-s * Math.round(h * 0.45), v * -Math.round(h2 * 0.7), 72),
          st(0, v * Math.round(h2 * 0.35), 96),
        ];
        return {
          kind,
          name,
          turn: 0,
          giants: [
            { a: 0, b: 0, c: 148, r },
            { a: -s * 2, b: v * 14, c: 292, r: r2 },
          ],
          ways: [
            { name: "hug it", steps: first },
            {
              name: "wide",
              steps: close(first, [
                st(-s * Math.round(h * 1.05), v * 14, 86),
                st(-s * 12, v * 4, 104),
                st(s * Math.round(h * 0.2), v * Math.round(h2 * 0.9), 96),
              ]),
            },
          ],
        };
      }
      case "hoops": {
        const steps: Step[] = [st(0, 0, 80)];
        let a = s;
        for (let i = 0; i < 4; i++) {
          steps.push(
            st(a * draw(12, 26), (draw(0, 1) ? 1 : -1) * draw(6, 18), draw(78, 90), SVR_RING),
          );
          if (draw(0, 2)) a = -a;
        }
        steps.push(st(0, 0, 70));
        return { kind, name, turn: 0, ways: [{ name: "the rings", steps }] };
      }
      case "pillars": {
        const first: Step[] = [st(0, 0, 70), st(s * 26, v * 3, 72, SVR_CORNER)];
        let e = -s;
        for (let i = 0; i < 3; i++) {
          first.push(st(e * K(draw(48, 58)), v * draw(-6, 6), draw(76, 86), SVR_CORNER));
          e = -e;
        }
        first.push(st(e * 26, 0, 80));
        return {
          kind,
          name,
          turn: 0,
          ways: [
            { name: "between", steps: first },
            {
              name: "over the top",
              steps: close(first, [st(0, v * 58, 110), st(0, v * 22, 120), st(0, v * -16, 110)]),
            },
          ],
        };
      }
    }
  };

  /* The parts: every one starts where the last ended, in the heading it left. */
  const parts: SvrPart[] = [],
    giants: { x: number; y: number; z: number; r: number; part: number }[] = [];
  let ox = 0,
    oy = 0,
    oz = 0,
    heading = 0,
    from = 0;
  const kinds: SvrPartKind[] = ["launch", ...order(draw, L.parts), "home"];
  kinds.forEach((kind, i) => {
    const p = plan(kind, heading),
      h = DEG(heading),
      c = icos(h),
      s = isin(h);
    const place = (a: number, b: number, d: number): [number, number, number] => [
      ox + Math.round(((a * c + d * s) * CM) / 16384),
      oy + b * CM,
      oz + Math.round(((d * c - a * s) * CM) / 16384),
    ];
    const ways = p.ways.map((w): SvrWay => {
      let a = 0,
        b = 0,
        d = 0;
      const posts: SvrPost[] = [{ x: ox, y: oy, z: oz, kind: 0 }];
      for (const q of w.steps) {
        a += q.a;
        b += q.b;
        d += q.c;
        const at = place(a, b, d);
        posts.push({ x: at[0], y: at[1], z: at[2], kind: q.kind ?? 0 });
      }
      const way: SvrWay = {
        name: w.name,
        posts,
        len: [],
        dx: [],
        dy: [],
        dz: [],
        nx: [],
        ny: [],
        nz: [],
        total: 0,
      };
      for (let j = 1; j < posts.length; j++) {
        const u = posts[j - 1]!,
          q = posts[j]!,
          x = q.x - u.x,
          y = q.y - u.y,
          z = q.z - u.z,
          l = Math.max(1, isqrt(x * x + y * y + z * z));
        way.len.push(l);
        way.dx.push(Math.round((x * Q) / l));
        way.dy.push(Math.round((y * Q) / l));
        way.dz.push(Math.round((z * Q) / l));
        way.total += l;
      }
      return way;
    });
    for (const g of p.giants ?? []) {
      const at = place(g.a, g.b, g.c);
      giants.push({ x: at[0], y: at[1], z: at[2], r: g.r * CM, part: i });
    }
    // All of a part's ways end on one plane: square to the heading the course leaves in.
    const out = DEG(heading + p.turn);
    for (const w of ways)
      for (let j = 0; j < w.len.length; j++) {
        const last = j === w.len.length - 1;
        const x = last ? isin(out) * 4 : w.dx[j]! + w.dx[j + 1]!,
          y = last ? 0 : w.dy[j]! + w.dy[j + 1]!,
          z = last ? icos(out) * 4 : w.dz[j]! + w.dz[j + 1]!,
          l = Math.max(1, isqrt(x * x + y * y + z * z));
        w.nx.push(Math.round((x * Q) / l));
        w.ny.push(Math.round((y * Q) / l));
        w.nz.push(Math.round((z * Q) / l));
      }
    parts.push({ kind, name: p.name, ways, len: ways[0]!.total, from });
    from += ways[0]!.total;
    const end = ways[0]!.posts.at(-1)!;
    ox = end.x;
    oy = end.y;
    oz = end.z;
    heading += p.turn;
  });

  /* The rocks: every formation is built round the ways themselves, so that nothing stands on a clear way. */
  const legs = parts.flatMap((p, pi) =>
    p.ways.flatMap((w, wi) =>
      w.len.map((len, j) => ({
        part: pi,
        way: wi,
        ax: w.posts[j]!.x,
        ay: w.posts[j]!.y,
        az: w.posts[j]!.z,
        dx: w.dx[j]!,
        dy: w.dy[j]!,
        dz: w.dz[j]!,
        len,
      })),
    ),
  );
  /** The space between a ball's skin and the nearest line of any way (1/256 m); `skip` leaves one way out. */
  const room = (x: number, y: number, z: number, r: number, part: number, skip = -1): number => {
    let best = 1e9;
    for (const g of legs) {
      if (g.part < part - 1 || g.part > part + 1 || (g.part === part && g.way === skip)) continue;
      const a = x - g.ax,
        b = y - g.ay,
        c = z - g.az,
        t = Math.max(0, Math.min(g.len, Math.round((a * g.dx + b * g.dy + c * g.dz) / Q)));
      const u = a - Math.round((g.dx * t) / Q),
        v = b - Math.round((g.dy * t) / Q),
        w = c - Math.round((g.dz * t) / Q),
        d = isqrt(u * u + v * v + w * w) - r;
      if (d < best) best = d;
    }
    return best;
  };
  const rocks: SvrRock[] = [];
  let group = 0;
  const cm = (m: number): number => Math.round((m * CM) / 100);
  const CLEAR = cm(L.clear),
    apart = (x: number, y: number, z: number, r: number, gap: number): boolean =>
      rocks.every((q) => {
        const a = q.x - x,
          b = q.y - y,
          c = q.z - z,
          d = q.r + r + gap;
        return (
          Math.abs(a) > d || Math.abs(b) > d || Math.abs(c) > d || a * a + b * b + c * c > d * d
        );
      });
  /** One rock: its ball, and lumps in its skin wherever they leave every way as clear as the ball does. */
  const shape = (): { cut: number; turn: number } => ({ cut: draw(0, 7), turn: draw(0, 3) });
  const rock = (
    x: number,
    y: number,
    z: number,
    r: number,
    part: number,
    iron: number,
    need: number,
    skip = -1,
    as = shape(),
  ): boolean => {
    if (room(x, y, z, r, part, skip) < need) return false;
    group++;
    rocks.push({ x, y, z, r, ...as, group, iron, part });
    if (r < 5 * CM) return true;
    const lumps = draw(1, 3);
    for (let i = 0; i < lumps; i++) {
      const a = draw(0, Q - 1),
        e = isin(draw(0, Q - 1)),
        c = isqrt(16384 * 16384 - e * e),
        lr = Math.round((r * draw(38, 58)) / 100),
        d = Math.round((r * draw(66, 78)) / 100);
      const lx = x + Math.round(((d * c) / 16384) * (icos(a) / 16384)),
        ly = y + Math.round((d * e) / 16384),
        lz = z + Math.round(((d * c) / 16384) * (isin(a) / 16384));
      if (room(lx, ly, lz, lr, part) >= Math.max(need, CLEAR))
        rocks.push({ x: lx, y: ly, z: lz, r: lr, ...shape(), group, iron, part });
    }
    return true;
  };
  for (const g of giants) rock(g.x, g.y, g.z, g.r, g.part, 0, 7 * CM);
  parts.forEach((p, pi) =>
    p.ways.forEach((w, wi) => {
      const next = parts[pi + 1]?.ways[0];
      for (let j = 0; j < w.len.length; j++) {
        const o = w.posts[j + 1]!,
          ix = w.dx[j]!,
          iy = w.dy[j]!,
          iz = w.dz[j]!;
        const last = j === w.len.length - 1,
          ux = last ? (next?.dx[0] ?? ix) : w.dx[j + 1]!,
          uy = last ? (next?.dy[0] ?? iy) : w.dy[j + 1]!,
          uz = last ? (next?.dz[0] ?? iz) : w.dz[j + 1]!;
        // Across the leg: a level side and an upright one (Q16).
        const sl = Math.max(1, isqrt(ix * ix + iz * iz)),
          sx = Math.round((iz * Q) / sl),
          sz = Math.round((-ix * Q) / sl);
        const vx = Math.round((iy * sz) / Q),
          vy = Math.round((iz * sx - ix * sz) / Q),
          vz = Math.round((-iy * sx) / Q);
        const put = (
          a: number,
          b: number,
          c: number,
          r: number,
          iron: number,
          need: number,
          skip = -1,
          as = shape(),
        ): boolean =>
          rock(
            o.x + Math.round((sx * a + vx * b + ix * c) / Q),
            o.y + Math.round((vy * b + iy * c) / Q),
            o.z + Math.round((sz * a + vz * b + iz * c) / Q),
            r,
            pi,
            iron,
            need,
            skip,
            as,
          );
        const tx = ux - ix,
          ty = uy - iy,
          tz = uz - iz,
          tl = isqrt(tx * tx + ty * ty + tz * tz);
        if (o.kind === SVR_CORNER || (tl > 32000 && o.kind === SVR_OPEN)) {
          // A great rock on the inside of the bend, a few on the outside.
          const r = (o.kind === SVR_CORNER ? draw(14, 20) : draw(18, 26)) * CM,
            d = r + draw(8, 10) * CM,
            inside = (k: number, n: number) =>
              o[n === 0 ? "x" : n === 1 ? "y" : "z"] +
              Math.round(((n === 0 ? tx : n === 1 ? ty : tz) * k) / Math.max(1, tl));
          if (p.kind === "pillars" || (o.kind === SVR_CORNER && draw(0, 3) === 0)) {
            // A pillar: a stack of rocks across the bend.
            for (let n = -2; n <= 2; n++) {
              const q = draw(9, 12) * CM;
              rock(
                inside(q + 7 * CM, 0) + Math.round((vx * n * 15 * CM) / Q),
                inside(q + 7 * CM, 1) + Math.round((vy * n * 15 * CM) / Q),
                inside(q + 7 * CM, 2) + Math.round((vz * n * 15 * CM) / Q),
                q,
                pi,
                n & 1,
                5 * CM,
              );
            }
          } else rock(inside(d, 0), inside(d, 1), inside(d, 2), r, pi, 0, 5 * CM);
          for (let n = 0; n < 3; n++) {
            const q = draw(5, 12) * CM,
              far = -(q + draw(16, 30) * CM);
            rock(
              inside(far, 0) + Math.round((sx * draw(-20, 20) * CM) / Q),
              inside(far, 1) + Math.round((vy * draw(-25, 25) * CM) / Q),
              inside(far, 2) + Math.round((sz * draw(-20, 20) * CM) / Q),
              q,
              pi,
              draw(0, 3) ? 0 : 1,
              CLEAR,
            );
          }
        }
        if (o.kind === SVR_SLOT) {
          // Two rocks a wing's width apart, more above and below: through it on the ship's edge, or not at all.
          const g = cm(L.slot);
          for (const e of [-1, 1]) {
            // Each stands off by its own skin, so the gap is the same whatever its shape.
            const r = draw(11, 15) * CM,
              as = shape(),
              out = svrReach({ r, ...as }, -e * sx, 0, -e * sz);
            put(e * (out + g), 0, 0, r, 1, -99 * CM, -1, as);
            for (const k of [-1, 1])
              put(
                e * (draw(8, 10) * CM + g),
                k * (r + draw(4, 6) * CM),
                draw(-3, 3) * CM,
                draw(8, 10) * CM,
                0,
                g - 40,
                -1,
              );
          }
          for (const k of [-1, 1]) put(0, k * draw(26, 30) * CM, 0, 10 * CM, 0, 12 * CM);
        }
        if (o.kind === SVR_RIDGE) {
          // A wall whose top stands over the line, with a lintel in front of it: too steep to climb with the engine, just right for a flip.
          const top = cm(L.ridge);
          for (let n = -2; n <= 2; n++) {
            const r = draw(12, 14) * CM,
              as = shape();
            put(
              n * 14 * CM,
              top - svrReach({ r, ...as }, vx, vy, vz) - Math.abs(n) * 60,
              0,
              r,
              n & 1,
              -99 * CM,
              -1,
              as,
            );
          }
          for (let n = -1; n <= 1; n++) {
            const r = draw(7, 9) * CM,
              as = shape();
            put(
              n * 13 * CM,
              svrReach({ r, ...as }, -vx, -vy, -vz) + cm(480),
              -34 * CM,
              r,
              n & 1 ? 0 : 1,
              cm(300),
              -1,
              as,
            );
          }
        }
        if (o.kind === SVR_RING) {
          const n = 8,
            R = draw(17, 20) * CM,
            ph = draw(0, Q / n);
          for (let k = 0; k < n; k++) {
            const g = ph + (k * Q) / n,
              r = draw(5, 7) * CM;
            put(
              Math.round((R * icos(g)) / 16384),
              Math.round((R * isin(g)) / 16384),
              draw(-3, 3) * CM,
              r,
              k % 3 ? 0 : 1,
              9 * CM,
            );
          }
        }
        if (p.kind === "ways" && wi === 0 && j < w.len.length - 1)
          for (let n = 0; n < 7; n++) {
            // the cave's walls
            const g = (n * Q) / 7,
              R = draw(20, 23) * CM;
            put(
              Math.round((R * icos(g)) / 16384),
              Math.round((R * isin(g)) / 16384),
              -44 * CM,
              draw(8, 11) * CM,
              n % 3 ? 0 : 1,
              8 * CM,
            );
          }
        // Rocks along the leg to pass close to: near its line, never on it.
        const every = (wi ? 60 : L.gap) * CM,
          many = Math.max(1, Math.round(w.len[j]! / every));
        for (let k = 1; k <= many; k++) {
          const g = draw(0, Q - 1),
            size = draw(0, 100),
            r = 3 * CM + Math.round((size * size * 9 * CM) / 10000),
            d = r + CLEAR + draw(20, 900),
            back = Math.round((w.len[j]! * (many + 1 - k)) / (many + 1));
          const x = Math.round((d * icos(g)) / 16384),
            y = Math.round((d * isin(g)) / 16384);
          put(x, y, -back, r, draw(0, 3) ? 0 : 1, CLEAR);
        }
        // And farther out, the big ones that make it a place: beyond the ways, never in them.
        for (let k = 0; k < 2; k++) {
          const g = draw(0, Q - 1),
            r = draw(14, 34) * CM,
            d = r + draw(30, 62) * CM,
            back = draw(0, 100) * CM;
          const x =
              o.x +
              Math.round(
                (sx * Math.round((d * icos(g)) / 16384) +
                  vx * Math.round((d * isin(g)) / 16384) -
                  ix * back) /
                  Q,
              ),
            y = o.y + Math.round((vy * Math.round((d * isin(g)) / 16384) - iy * back) / Q),
            z =
              o.z +
              Math.round(
                (sz * Math.round((d * icos(g)) / 16384) +
                  vz * Math.round((d * isin(g)) / 16384) -
                  iz * back) /
                  Q,
              );
          if (apart(x, y, z, r, 5 * CM)) rock(x, y, z, r, pi, draw(0, 4) ? 0 : 1, 22 * CM);
        }
      }
    }),
  );

  const cells = new Map<number, SvrRock[]>();
  for (const k of rocks) {
    const m = k.r + REACH;
    for (let x = Math.floor((k.x - m) / CELL); x <= Math.floor((k.x + m) / CELL); x++)
      for (let y = Math.floor((k.y - m) / CELL); y <= Math.floor((k.y + m) / CELL); y++)
        for (let z = Math.floor((k.z - m) / CELL); z <= Math.floor((k.z + m) / CELL); z++) {
          const key = cellKey(x, y, z),
            list = cells.get(key);
          if (list) list.push(k);
          else cells.set(key, [k]);
        }
  }
  return { rev, seed, level, parts, rocks, len: from, cells };
}

const built = new Map<string, SvrCourse>();
let last: SvrCourse | null = null;
/** The course of a seed at a level (kept: a phone plays one, the server grades a room of them). */
export function svrCourse(seed: number, level: SvrLevel, rev: SvrRev): SvrCourse {
  // The sim asks every tick, nearly always for the same one.
  if (last && last.seed === seed && last.level === level && last.rev === rev) return last;
  const key = `${rev}:${level}:${seed}`;
  let c = built.get(key);
  if (!c) {
    if (built.size > 12) built.delete(built.keys().next().value!);
    built.set(key, (c = build(seed, level, rev)));
  }
  last = c;
  return c;
}
