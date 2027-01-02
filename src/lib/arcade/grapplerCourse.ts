/**
 * Grappler's forest (swingRev 24), dealt from the round's seed. Whole numbers only: places are 1/256 of a unit (the Captain stands 140
 * units tall, y grows downward).
 *
 * Three heights run the whole way side by side. The canopy is the fastest air and has the fewest vines. The middle is a hand of
 * figures (vines, a climb, a drop, a long gap, sliding vines, trunks to kick off, branches to run, gates to fly through, a brass wheel
 * to go over the top of) shuffled fresh, never the same one twice running. The forest floor is banks over a river, with low vines to
 * climb back up by. Nothing repeats from one seed to the next, so there is nothing to learn by heart.
 */
import { GR_LEVELS, type GrLevel } from "./grapplerLevels";

export const GR_FP = 256;
/** Kinds of hold: a vine, a brass wheel he can go right round, a vine on a rail. */
export const GR_VINE = 0;
export const GR_WHEEL = 1;
export const GR_SLIDE = 2;
/** How high a hold hangs: by the ground, in the middle, on the way up, in the canopy. */
export const GR_LOW = 0;
export const GR_MID = 1;
export const GR_UP = 2;
export const GR_TOP = 3;

/** The middle of the water's top, and the ground's height (units). */
export const GR_WATER = 1150;
export const GR_GROUND = 1045;

export interface GrRing {
  i: number;
  x: number;
  y: number;
  kind: number;
  tier: number;
  /** A sliding vine: how far either side it goes, where in its slide it starts and its speed (65536ths of a turn a tick). */
  amp: number;
  ph: number;
  sp: number;
}
export interface GrPlat {
  i: number;
  x0: number;
  x1: number;
  y: number;
  /** The forest floor, or a branch. */
  floor: boolean;
}
export interface GrTrunk {
  i: number;
  /** The face he meets. */
  x: number;
  y0: number;
  y1: number;
}
export type GrSolidKind = "hang" | "root" | "log";
export interface GrSolid {
  i: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  kind: GrSolidKind;
}
export interface GrCourse {
  seed: number;
  level: GrLevel;
  /** The flag. */
  finish: number;
  rings: readonly GrRing[];
  plats: readonly GrPlat[];
  trunks: readonly GrTrunk[];
  solids: readonly GrSolid[];
  /** Everything near a place, by GR_STRIP. */
  strips: readonly GrStrip[];
}
export interface GrStrip {
  rings: readonly GrRing[];
  plats: readonly GrPlat[];
  trunks: readonly GrTrunk[];
  solids: readonly GrSolid[];
}
export const GR_STRIP = 400 * GR_FP;
export const grStrip = (c: GrCourse, x: number): GrStrip => c.strips[Math.max(0, Math.min(c.strips.length - 1, Math.trunc(x / GR_STRIP)))]!;

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
type Bare<T> = Omit<T, "i">;

function build(seed: number, level: GrLevel): GrCourse {
  const L = GR_LEVELS[level];
  let a = (seed ^ 0x9e3779b9) >>> 0;
  const draw = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  /** A whole number from a to b. */
  const R = (lo: number, hi: number): number => lo + (hi <= lo ? 0 : draw() % (hi - lo + 1));
  const chance = (pct: number): boolean => draw() % 100 < pct;
  const rings: Bare<GrRing>[] = [], plats: Bare<GrPlat>[] = [], trunks: Bare<GrTrunk>[] = [], solids: Bare<GrSolid>[] = [], marks: [number, number][] = [];
  const ring = (x: number, y: number, kind = GR_VINE, tier = GR_MID, amp = 0): void => {
    const ph = R(0, 65535), sp = Math.trunc((R(188, 271) * L.slideSpeed) / 100);
    rings.push({ x, y, kind, tier, amp, ph, sp });
  };
  const plat = (x0: number, x1: number, y: number, floor: boolean): void => void plats.push({ x0, x1, y, floor });
  plat(-400, 330, 760, false);

  // The middle.
  let x = 300, y = 540;
  const far = L.length;
  const gap = (lo: number, hi: number): number => Math.min(372, Math.trunc((R(lo, hi) * L.gap) / 100));
  const next = (lo: number, hi: number, top = 480, low = 610, step = 75): void => {
    x += gap(lo, hi);
    y = clamp(y + R(-step, step), top, low);
  };
  const figures: Record<string, () => void> = {
    vines() {
      for (let n = R(2, 4); n > 0; n--) {
        next(190, 275);
        ring(x, y);
      }
    },
    climb() {
      for (let n = 3; n > 0; n--) {
        x += gap(185, 235);
        y = clamp(y - R(40, 75), 400, 640);
        ring(x, y);
      }
    },
    drop() {
      y = R(430, 480);
      for (let n = 3; n > 0; n--) {
        x += gap(215, 285);
        y = clamp(y + R(35, 70), 430, 650);
        ring(x, y);
      }
    },
    long() {
      next(325, 385, 470, 560);
      ring(x, y);
      next(200, 250);
      ring(x, y);
    },
    slide() {
      for (let n = 2; n > 0; n--) {
        next(240, 285);
        ring(x, y, GR_SLIDE, GR_MID, R(L.slide[0], L.slide[1]));
      }
    },
    trunk() {
      x += R(265, 320);
      const top = y + R(-10, 90);
      trunks.push({ x, y0: top, y1: top + R(230, 290) });
      if (chance(45)) {
        x += R(310, 375);
        const t2 = clamp(top + R(-150, 40), 430, 690);
        trunks.push({ x, y0: t2, y1: t2 + R(230, 290) });
      }
      next(290, 355, 470, 590);
      ring(x, y);
    },
    branch() {
      const len = R(260, 560), top = R(755, 850), x0 = x + R(205, 270);
      plat(x0, x0 + len, top, false);
      marks.push([x0 - 120, x0 + len + 120]);
      x = x0 + len;
      next(215, 290, 490, 600);
      ring(x, y);
      if (chance(35)) {
        const b0 = x + R(215, 270), l2 = R(210, 320);
        plat(b0, b0 + l2, R(730, 840), false);
        marks.push([b0 - 120, b0 + l2 + 120]);
        x = b0 + l2;
        next(215, 290);
        ring(x, y);
      }
    },
    gate() {
      x += R(240, 290);
      const mid = [R(430, 480), R(555, 605), R(670, 715)][R(0, 2)]!, half = R(L.gate[0], L.gate[1]), w = R(54, 78);
      const from = mid - half - R(170, 230);
      solids.push({ x0: x, x1: x + w, y0: from, y1: mid - half, kind: "hang" });
      solids.push({ x0: x, x1: x + w, y0: mid + half, y1: Math.min(865, mid + half + R(70, 130)), kind: "root" });
      marks.push([x - 160, x + w + 160]);
      x += w;
      next(170, 235, 500, 600);
      ring(x, y);
    },
    wheel() {
      next(215, 255, 500, 560);
      ring(x, y, GR_WHEEL);
      next(255, 310, 520, 600);
      ring(x, y);
    },
  };
  const bag = ["vines", "vines", "climb", "drop", "long", "slide", "branch", "branch"];
  for (let n = L.trunks; n > 0; n--) bag.push("trunk");
  for (let n = L.gates; n > 0; n--) bag.push("gate");
  next(190, 230);
  ring(x, y);
  next(190, 240);
  ring(x, y);
  let wheelAt = R(1800, 3000), last = "", hand: string[] = [];
  while (x < far - 900) {
    if (x > wheelAt) {
      // A wheel, then clear air to be flung through.
      figures["wheel"]!();
      wheelAt = x + R(L.wheels[0], L.wheels[1]);
      for (const f of chance(50) ? ["vines", "drop"] : ["drop", "vines"]) figures[f]!();
      last = "vines";
      continue;
    }
    if (!hand.length) {
      hand = bag.slice();
      for (let i = hand.length - 1; i > 0; i--) {
        const j = R(0, i);
        [hand[i], hand[j]] = [hand[j]!, hand[i]!];
      }
    }
    last = hand.splice(Math.max(0, hand.findIndex((f) => f !== last)), 1)[0]!;
    figures[last]!();
  }
  while (x < far - 260) {
    next(190, 250);
    ring(x, y);
  }

  // The canopy: runs of few vines with clearings between, and two vines to climb to each by.
  const way: number[] = [];
  for (let cx = R(900, 1700); cx < far - 800; cx += R(L.clearing[0], L.clearing[1])) {
    way.push(cx - R(235, 290));
    let cy = R(205, 235), up = 0;
    for (let n = R(L.canopy[0], L.canopy[1]); n > 0 && cx < far - 200; n--) {
      if (up > 2 && up % 4 === 3) way.push(cx - R(235, 290));
      ring(cx, cy, chance(14) ? GR_SLIDE : GR_VINE, GR_TOP, 55);
      cx += R(290, 372);
      cy = clamp(cy + (up++ ? R(-60, 60) : R(-70, -20)), 100, 205);
    }
  }
  for (const wx of way) {
    ring(wx, R(320, 360), GR_VINE, GR_UP);
    ring(wx - R(235, 290), R(400, 440), GR_VINE, GR_UP);
  }

  // The forest floor: long banks, gaps a leap can cross, fallen trunks, and low vines to climb by.
  for (let fx = -700; fx < far + 1400; ) {
    let len = R(420, 980);
    const top = GR_GROUND + R(-14, 14);
    // No leap under a low root.
    for (const b of solids) if (b.kind === "root" && b.x0 > fx && b.x0 - 320 < fx + len && b.x1 + 160 > fx + len) len = b.x1 + 200 - fx;
    plat(fx, fx + len, top, true);
    const lx = fx + Math.trunc((R(35, 60) * len) / 100);
    if (len > 620 && lx > 400 && chance(60) && !solids.some((b) => b.kind === "root" && Math.abs(b.x0 - lx) < 300)) solids.push({ x0: lx, x1: lx + 62, y0: top - 52, y1: top, kind: "log" });
    fx += len + R(L.river[0], L.river[1]);
  }
  for (let lx = R(500, 900); lx < far - 400; lx += R(L.low[0], L.low[1])) if (!marks.some(([m, n]) => lx > m && lx < n) && !trunks.some((t) => Math.abs(t.x - lx) < 140)) ring(lx, R(730, 765), GR_VINE, GR_LOW);

  const F = GR_FP;
  const ringsOf = rings.map((q, n) => ({ q, n })).sort((p, r) => p.q.x - r.q.x || p.n - r.n).map(({ q }, i): GrRing => ({ ...q, i, x: q.x * F, y: q.y * F, amp: q.kind === GR_SLIDE ? q.amp * F : 0 }));
  const platsOf = plats.map((q, i): GrPlat => ({ ...q, i, x0: q.x0 * F, x1: q.x1 * F, y: q.y * F }));
  const trunksOf = trunks.map((q, i): GrTrunk => ({ ...q, i, x: q.x * F, y0: q.y0 * F, y1: q.y1 * F }));
  const solidsOf = solids.map((q, i): GrSolid => ({ ...q, i, x0: q.x0 * F, x1: q.x1 * F, y0: q.y0 * F, y1: q.y1 * F }));
  return grWithStrips({ seed, level, finish: far * F, rings: ringsOf, plats: platsOf, trunks: trunksOf, solids: solidsOf, strips: [] });
}
/** The same course looked up by strips (also for a course with some vines taken down, in the tuning scripts). */
export function grWithStrips(c: GrCourse): GrCourse {
  const strips: GrStrip[] = [], F = GR_FP;
  for (let i = 0; i <= Math.ceil((c.finish + 1400 * F) / GR_STRIP); i++) {
    const a = i * GR_STRIP - 500 * F, b = (i + 1) * GR_STRIP + 500 * F;
    strips.push({
      rings: c.rings.filter((q) => q.x > a - 100 * F && q.x < b + 100 * F),
      plats: c.plats.filter((q) => q.x1 > a && q.x0 < b),
      trunks: c.trunks.filter((q) => q.x > a && q.x < b),
      solids: c.solids.filter((q) => q.x1 > a && q.x0 < b),
    });
  }
  return { ...c, strips };
}

const built = new Map<string, GrCourse>();
/** The course of a seed at a level (kept: a phone plays one, the server grades a room of them). */
export function grCourse(seed: number, level: GrLevel): GrCourse {
  const key = `${level}:${seed}`;
  let c = built.get(key);
  if (!c) {
    if (built.size > 12) built.delete(built.keys().next().value!);
    built.set(key, (c = build(seed, level)));
  }
  return c;
}
/** For the tuning scripts only: play a changed course under a seed. */
export function grUseCourse(c: GrCourse): void {
  built.set(`${c.level}:${c.seed}`, c);
}
