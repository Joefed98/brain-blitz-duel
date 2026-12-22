/**
 * Crazy Golf golfRev 5's holes (the signed Sports redesign, gallery #715, Dec 2026; docs/arcade-standard/minigolf.md
 * "golfRev 5"): golfRev 3's catalogue (minigolfHolesV3.ts, the same ids, tees, cups and levels) with two changes, both
 * decided from the hole's id and level alone, so a hole is the same in every course it is dealt in:
 *
 * 1. **Redundant obstacles cut** (Joe, 18 Dec 2026: cut the points-only extras). A boulder or dome that no proven route
 *    meets on any variant at any level, and a second bunker no route meets, gave the player nothing to do; they are
 *    taken out of the template (V5_CUTS, measured on golfRev 3's witness routes). The classics stay: windmills,
 *    castles, tunnels, loops, bridges, ponds, the bunker the route plays round, the bowls and the swells. Hard and
 *    Expert's extra hazards (the level lever) are kept as they are.
 * 2. **Landing surfaces and shortcuts** (the signature mechanic). Up to three pads lie flat on the felt; a putt rolls
 *    over them, but a chip that lands on one is changed by it (minigolf.ts mgRollTickV3):
 *    - absorb (a soft mat near the cup): the ball stops dead where it lands;
 *    - spring (a trampoline in front of a windmill's or castle's wall): the ball bounces on, high, over the wall and
 *      everything on it (only the fence stops it) and comes down beyond: the shortcut, which only a chip onto the
 *      spring opens;
 *    - deflect (a kicker plate out on the fairway): the ball is kicked off towards the wall's opening, rolling.
 *    Each pad is placed by a fixed search on the built hole (clear of every wall, hazard, prop, tee and cup), so it is
 *    always on open felt.
 *
 * Imports nothing from minigolf.ts but types (the water and sand tests are passed in), as minigolfHolesV3.ts.
 */
import { fp } from "./engine";
import { buildHoleV3, decodeHoleId, HOLE_TEMPLATES, type HoleTemplate } from "./minigolfHolesV3";
import { closestOnSeg, idiv, ilen, NORM_ONE } from "./sportsKit";
import type { MgHole, MgLevel, MgPad } from "./minigolf";

/** Pad kinds (the sim's numbers). */
export const MG_PAD_ABSORB = 1;
export const MG_PAD_SPRING = 2;
export const MG_PAD_DEFLECT = 3;
/** A pad's radius (px): a chip whose centre lands within it is changed by it. */
export const MG_PAD_R = 18;

/**
 * The redundant obstacles cut on golfRev 5, by template index: boulders (`rocks`), domes (`hills`) and second bunkers
 * (`sands`, by group), each named by its index in the template's own list. Measured once on golfRev 3's witness routes
 * (every variant at every level; none of them comes within 4 px of these): docs/arcade-standard/minigolf.md "golfRev 5".
 */
export const V5_CUTS: Readonly<Record<number, { rocks?: readonly number[]; hills?: readonly number[]; sands?: readonly number[] }>> = {
  2: { rocks: [0] },
  3: { sands: [0] },
  5: { sands: [1] },
  8: { rocks: [1] },
  11: { rocks: [0] },
  14: { rocks: [0], sands: [1] },
  15: { sands: [1] },
  17: { hills: [0], sands: [0, 2] },
  18: { rocks: [0, 1], sands: [1] },
  19: { sands: [1] },
};

/** A template with its golfRev 5 cuts applied (the catalogue's own object when nothing is cut). */
export function templateV5(index: number): HoleTemplate {
  const t = HOLE_TEMPLATES[index]!;
  const cut = V5_CUTS[index];
  if (!cut) return t;
  const keep = <T,>(list: readonly T[], drop: readonly number[] | undefined): T[] => list.filter((_, i) => !(drop ?? []).includes(i));
  return {
    ...t,
    ...(t.rocks ? { rocks: keep(t.rocks, cut.rocks) } : null),
    ...(t.hills ? { hills: keep(t.hills, cut.hills) } : null),
    ...(t.sands ? { sands: keep(t.sands, cut.sands) } : null),
  };
}

/** The water and sand tests (minigolf.ts), passed in so this file imports no values from it. */
export interface HoleTests {
  wet: (h: MgHole, x: number, y: number) => boolean;
  sand: (h: MgHole, x: number, y: number) => boolean;
}

/** Whether (x, y) is inside the polygon (even-odd crossing, integer). */
function insidePoly(poly: readonly number[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const xi = poly[i]!;
    const yi = poly[i + 1]!;
    const xj = poly[j]!;
    const yj = poly[j + 1]!;
    if (yi > y !== yj > y) {
      // x of the edge at y, compared without division: (x − xi)(yj − yi) < (xj − xi)(y − yi), sign-corrected.
      const lhs = (x - xi) * (yj - yi);
      const rhs = (xj - xi) * (y - yi);
      if (yj - yi > 0 ? lhs < rhs : lhs > rhs) inside = !inside;
    }
  }
  return inside;
}

/** Ring offsets (px) for the hazard test round a pad: 8 points. */
const RING: readonly [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [7, 7],
  [-7, 7],
  [7, -7],
  [-7, -7],
];

/** Whether a pad of radius r px at (x, y) (units) sits on open felt: clear of every wall, hazard, prop, tee, cup and pad. */
function padFree(h: MgHole, tests: HoleTests, pads: readonly MgPad[], x: number, y: number): boolean {
  const r = fp(MG_PAD_R);
  if (!insidePoly(h.poly, x, y)) return false;
  for (const s of h.segs) {
    const c = closestOnSeg(s, x, y);
    if (ilen(x - c.x, y - c.y) < r + s.r + fp(6)) return false;
  }
  if (tests.wet(h, x, y) || tests.sand(h, x, y)) return false;
  for (const [dx, dy] of RING) {
    const l = ilen(dx, dy);
    const px = x + idiv(dx * (r + fp(4)), l);
    const py = y + idiv(dy * (r + fp(4)), l);
    if (tests.wet(h, px, py) || tests.sand(h, px, py)) return false;
  }
  const away = (cx: number, cy: number, gap: number) => ilen(x - cx, y - cy) >= gap;
  for (const c of [...h.rocks, ...h.planters]) if (!away(c.x, c.y, c.r + r + fp(6))) return false;
  for (const c of h.hills ?? []) if (!away(c.x, c.y, c.r + r)) return false;
  for (const t of h.tunnels ?? []) if (!away(t.x, t.y, r + fp(20)) || !away(t.ox, t.oy, r + fp(20))) return false;
  for (const l of h.loops ?? []) if (!away(l.ax, l.ay, r + fp(22)) || !away(l.bx, l.by, r + fp(22))) return false;
  for (const b of h.bridges ?? []) if (x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r) return false;
  for (const g of h.gates ?? []) {
    if (!away(g.cx, g.cy, g.half + r + fp(14))) return false;
    for (const b of g.boxes ?? []) if (x > b.x0 - r - fp(6) && x < b.x1 + r + fp(6) && y > b.y0 - r - fp(6) && y < b.y1 + r + fp(6)) return false;
  }
  if (!away(h.cup.x, h.cup.y, r + fp(18))) return false;
  if (!away(h.tee.x, h.tee.y, r + fp(26))) return false;
  for (const p of pads) if (!away(p.x, p.y, p.r + r + fp(10))) return false;
  return true;
}

/** Which side of a gate's wall a point is on (−1, 0 or 1). */
function sideOf(g: NonNullable<MgHole["gates"]>[number], x: number, y: number): number {
  const d = g.across ? y - g.cy : x - g.cx;
  return d > 0 ? 1 : d < 0 ? -1 : 0;
}

/** A unit direction (NORM_ONE) from a to b; (0, −NORM_ONE) when they meet. */
function dirTo(ax: number, ay: number, bx: number, by: number): { dx: number; dy: number } {
  const l = ilen(bx - ax, by - ay);
  if (l <= 0) return { dx: 0, dy: -NORM_ONE };
  return { dx: idiv((bx - ax) * NORM_ONE, l), dy: idiv((by - ay) * NORM_ONE, l) };
}

/**
 * The pads of a built hole (a fixed search, units): the spring in front of the first wall that stands between the tee
 * and the cup (the candidate whose far side lies nearest the cup), the deflect plate out on the fairway kicking towards
 * that wall's opening (or the cup), the absorb mat near the cup on the side the ball comes from. A pad with no free
 * place is left out.
 */
export function placePadsV5(h: MgHole, tests: HoleTests): MgPad[] {
  const pads: MgPad[] = [];
  const R = fp(MG_PAD_R);
  const gates = h.gates ?? [];
  const wall = gates.find((g) => sideOf(g, h.tee.x, h.tee.y) !== 0 && sideOf(g, h.tee.x, h.tee.y) === -sideOf(g, h.cup.x, h.cup.y)) ?? null;
  // Spring: on the tee's side of the wall, along it away from the opening.
  if (wall) {
    const teeSide = sideOf(wall, h.tee.x, h.tee.y);
    let best: { x: number; y: number; score: number } | null = null;
    for (let u = 40; u <= 170; u += 8) {
      for (const sgn of [-1, 1]) {
        for (const v of [36, 44, 52, 60]) {
          const along = wall.half + fp(u);
          const x = wall.across ? wall.cx + sgn * along : wall.cx + teeSide * fp(v);
          const y = wall.across ? wall.cy + teeSide * fp(v) : wall.cy + sgn * along;
          if (!padFree(h, tests, pads, x, y)) continue;
          // Where a hop over the wall comes down: the mirror of the pad, 60 px further.
          const fx = wall.across ? x : wall.cx - teeSide * fp(v + 60);
          const fy = wall.across ? wall.cy - teeSide * fp(v + 60) : y;
          const score = ilen(fx - h.cup.x, fy - h.cup.y);
          if (!best || score < best.score) best = { x, y, score };
        }
      }
    }
    if (best) pads.push({ kind: MG_PAD_SPRING, x: best.x, y: best.y, r: R, dx: 0, dy: 0 });
  }
  // Deflect: between the tee and the wall's opening (or the cup), off the straight line, kicking towards the target.
  const tx = wall ? wall.cx : h.cup.x;
  const ty = wall ? wall.cy : h.cup.y;
  const line = dirTo(h.tee.x, h.tee.y, tx, ty);
  const span = ilen(tx - h.tee.x, ty - h.tee.y);
  deflect: for (const f of [512, 384, 640, 256]) {
    for (const off of [80, 100, 60, 120]) {
      for (const sgn of [1, -1]) {
        const mx = h.tee.x + idiv(idiv(span * f, 1024) * line.dx, NORM_ONE);
        const my = h.tee.y + idiv(idiv(span * f, 1024) * line.dy, NORM_ONE);
        const x = mx + idiv(-line.dy * sgn * fp(off), NORM_ONE);
        const y = my + idiv(line.dx * sgn * fp(off), NORM_ONE);
        if (!padFree(h, tests, pads, x, y)) continue;
        const d = dirTo(x, y, tx, ty);
        pads.push({ kind: MG_PAD_DEFLECT, x, y, r: R, dx: d.dx, dy: d.dy });
        break deflect;
      }
    }
  }
  // Absorb: round the cup, nearest the side the ball comes from first.
  const toTee = dirTo(h.cup.x, h.cup.y, h.tee.x, h.tee.y);
  absorb: for (const rad of [46, 56, 66, 78]) {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
      // Rotate toTee by k × 22.5° (integer: cos and sin of 22.5° in 4096ths are 3784 and 1567).
      let dx = toTee.dx;
      let dy = toTee.dy;
      const steps = Math.abs(k);
      for (let i = 0; i < steps; i++) {
        const s = k > 0 ? 1567 : -1567;
        const nx = idiv(dx * 3784 - dy * s, NORM_ONE);
        const ny = idiv(dx * s + dy * 3784, NORM_ONE);
        dx = nx;
        dy = ny;
      }
      const x = h.cup.x + idiv(dx * fp(rad), NORM_ONE);
      const y = h.cup.y + idiv(dy * fp(rad), NORM_ONE);
      if (!padFree(h, tests, pads, x, y)) continue;
      pads.push({ kind: MG_PAD_ABSORB, x, y, r: R, dx: 0, dy: 0 });
      break absorb;
    }
  }
  return pads;
}

/** golfRev 5's hole `id` for course slot `index` at `level`: the cut template's hole with its pads and its fence. */
export function buildHoleV5(id: number, index: number, level: MgLevel, tests: HoleTests): ReturnType<typeof buildHoleV3> & { pads: MgPad[]; fence: MgHole["segs"] } {
  const d = decodeHoleId(id);
  if (!d) throw new Error(`minigolf: no hole ${id}`);
  const h = buildHoleV3(id, index, level, templateV5(d.template));
  // The fence (the course's own outline): the only thing a spring's high hop meets.
  const fence = h.segs.filter((s) => s.r === 0);
  // The hole keeps rev 3 (its water, sand and art read golfRev 3's shapes); `pads` marks golfRev 5.
  const built = { ...h, fence, pads: [] as MgPad[] };
  built.pads = placePadsV5(built, tests);
  return built;
}

/**
 * golfRev 6's hole (22 Dec 2026, docs/gameplay/games/minigolf.md): golfRev 5's, with the ground's pull the same at every
 * level (Normal's: the physics never changes) and the level's own pad radius. The pads stand where the same search puts a
 * full-size pad, so a level only makes the landing zone smaller. Easy and Normal are golfRev 5's holes exactly.
 */
export function buildHoleV6(id: number, index: number, level: MgLevel, padR: number, tests: HoleTests): ReturnType<typeof buildHoleV5> {
  const d = decodeHoleId(id);
  if (!d) throw new Error(`minigolf: no hole ${id}`);
  const h = buildHoleV3(id, index, level, templateV5(d.template), 256);
  const built = { ...h, fence: h.segs.filter((s) => s.r === 0), pads: [] as MgPad[] };
  built.pads = placePadsV5(built, tests).map((p) => ({ ...p, r: fp(padR) }));
  return built;
}
