// Independent control experiment based on ../hover-observer.ts at 86815e653.
// Keep the existing audit and its ordering stable. Run via study.ts, one policy per process.
// The baseline prefix is computed fresh. Repeat only inputs preceding the switch,
// then discard the old plan and continue from masked observations.
const d = new Int32Array(128 * 222),
  result = new Int32Array(4096),
  paths = new Int32Array(220 * 1024);
import {
  HOVER_FIRST_X,
  HOVER_SPACING,
  HOVER_CENTRE_TOL,
  HOVER_DISC_R,
  HOVER_DISC_X,
  HOVER_GRAVITY,
  HOVER_IMPULSE,
  HOVER_PILLAR_W,
  HOVER_STAR_R,
  HOVER_TERMINAL,
  hoverBottom,
  hoverCentreY,
  hoverGapTop,
  hoverScrollOf,
  hoverStarY,
  type HoverState,
} from "../../../src/lib/arcade/hover";
import type { ArcadeGame } from "../../../src/lib/arcade/engine";
import { HUMAN_LIMITS, PROFILES } from "../../../scripts/arcade-skill-bands/human";

import { hoverStandardParts } from "../../../src/lib/arcade/hover";

let policy = process.argv[2];
let salt = 0;
export function setNoiseSeed(n: number) {
  salt = n;
}
let prefix: number[] = [];
export function retry(taps: number[], i: number) {
  prefix = taps;
  policy = i < 0 ? "base" : process.argv[2];
  // The extra current-bank trial varies vertical speed and altitude independently.
  if (policy === "reserve") {
    target = [205, 255, 300, 330, 355, 380, 415, 460][i % 8]!;
    descent = [2, 6.5, 0, 8, 4, 3][Math.floor(i / 8) % 6]!;
  } else target = [345, 290, 400, 245, 445, 325, 375, 310][i % 8]! || 347;
  configureSearch(9 + ((7 * i) % 17), 10 + (i % 3), 0);
}
const skill = PROFILES[policy as keyof typeof PROFILES];
let safe = false;
let target = 347,
  descent = 4.5;
const FP = 256;
const TICK_MS = 1000 / 60;
/** Taps at least this many ticks apart: Joe's 0.15 s to move (9 ticks). */
export const PROOF_TAP_GAP = Math.ceil(HUMAN_LIMITS.moveMs / TICK_MS);
/** Nothing is known until it has been on screen this many ticks: Joe's 0.25 s to react (15 ticks). */
export const PROOF_LAG = Math.ceil(HUMAN_LIMITS.reactMs / TICK_MS);
/** Ticks between re-plans. */
let REPLAN = 22,
  shift = 11,
  margin = 64;
export function configureSearch(a: number, b: number, c: number) {
  REPLAN = a;
  shift = b;
  margin = c;
}
/** States the plan's search keeps a tick (the flawless bot's 6,000 finds no better line with the limits on, and is slower). */
export const PROOF_BEAM = 1000;
const clampV = (v: number) => Math.max(-HOVER_TERMINAL, Math.min(HOVER_TERMINAL, v));
/** A flap's climb (fixed-point) and the ticks from the tap to its top. */
const [ARC, APEX_TICKS] = (() => {
  let v = HOVER_IMPULSE;
  let y = 0;
  let best = 0;
  let at = 0;
  for (let k = 0; k < 60; k++) {
    if (k > 0) v = clampV(v + HOVER_GRAVITY);
    y += v;
    if (y < best) {
      best = y;
      at = k;
    }
  }
  return [-best, at];
})();

interface Item {
  x0: number;
  y: (t: number) => number;
  r: number;
  from: number;
  to: number;
  w: number;
}

/** The distance after each tick from `s`, passing barriers as the sim does (a line that never crashes). */
function timeline(s: HoverState, ticks: number): number[] {
  const out = [s.distance];
  let d = s.distance;
  let g = s.gates;
  for (let k = 1; k <= ticks; k++) {
    d += hoverScrollOf(s, g);
    while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R)))
      g++;
    out.push(d);
  }
  return out;
}

/**
 * Plans taps from `s` with what is known (everything left of world x `known`, fixed-point); returns absolute tap
 * ticks (may be empty) or null when no line survives.
 */
function planProof(s: HoverState, lastTap: number, known: number, beamWidth: number): number[] | null {
  const dist = timeline(s, 220);
  const bottom = hoverBottom(s);
  const t0 = s.tick;
  const knownPillar = (p: { x0: number }) => p.x0 < known;
  // The horizon: while the saucer's front stays in known space (nothing unseen can be hit before it).
  let H = 0;
  while (H < 219 && dist[H + 1]! + HOVER_DISC_X + (s.discR ?? HOVER_DISC_R) < known) H++;
  H = Math.max(1, H);
  type Band = { ranges: [number, number][]; tight: [number, number] | null; centre: number | null };
  const bands: (Band | null)[] = new Array(220).fill(null);
  for (let k = 1; k < 220; k++) {
    const d = dist[k]!;
    for (let pi = Math.max(0, s.gates - 1); pi < s.pillars.length; pi++) {
      const p = s.pillars[pi]!;
      if (!knownPillar(p)) break;
      const left = p.x0 - d;
      if (!(
        left + HOVER_PILLAR_W > HOVER_DISC_X - (s.discR ?? HOVER_DISC_R) &&
        left < HOVER_DISC_X + (s.discR ?? HOVER_DISC_R)
      ))
        continue;
      const ranges: [number, number][] = [
        [
          hoverGapTop(p, t0 + k) + (s.discR ?? HOVER_DISC_R),
          hoverGapTop(p, t0 + k) + p.gapH - (s.discR ?? HOVER_DISC_R),
        ],
      ];
      if (p.gap2Top !== undefined)
        ranges.push([p.gap2Top + (s.discR ?? HOVER_DISC_R), p.gap2Top + (p.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R)]);
      let tight: [number, number] | null = null;
      let centre: number | null = null;
      if (p.tightTop !== undefined) {
        tight = [p.tightTop + (s.discR ?? HOVER_DISC_R), p.tightTop + (p.tightH ?? 0) - (s.discR ?? HOVER_DISC_R)];
        if (left <= HOVER_DISC_X && HOVER_DISC_X <= left + HOVER_PILLAR_W) centre = hoverCentreY(p);
      }
      bands[k] = { ranges, tight, centre };
    }
  }
  // A known gold gate whose flap is due inside the horizon is planned through (its whole barrier is in view).
  for (const p of s.pillars) {
    if (p.tightTop === undefined || !knownPillar(p)) continue;
    const mid = p.x0 + (HOVER_PILLAR_W >> 1) - HOVER_DISC_X;
    if (mid <= dist[0]!) continue;
    let k = 0;
    while (k < 219 && dist[k]! < mid) k++;
    if (k > H && k - APEX_TICKS - 2 <= H) {
      const end = p.x0 + HOVER_PILLAR_W + (s.discR ?? HOVER_DISC_R) - HOVER_DISC_X;
      while (k < 218 && dist[k]! < end) k++;
      H = Math.max(H, k);
    }
  }
  // A known barrier the horizon ends inside is planned through to its end.
  while (H < 218 && bands[H] && bands[H + 1]) H++;
  if (H < 218 && bands[H]) H++;
  // With fixed horizontal pitch, aim to be ready to change altitude when
  // the NEXT delayed observation is due. No unseen gap heights enter this.
  if (safe && (policy === "poise" || policy === "reserve")) {
    const x = HOVER_FIRST_X + s.pillars.length * HOVER_SPACING - 359 * FP;
    let k = 0;
    while (k < 180 && dist[k]! < x) k++;
    H = Math.max(1, k + 15);
    while (H < 218 && bands[H] && bands[H + 1]) H++;
  }
  // Items in view (known), in course order.
  const items: Item[] = [];
  const add = (x0: number, y: (t: number) => number, w: number) => {
    if (x0 - HOVER_STAR_R >= known) return;
    const reach = (s.discR ?? HOVER_DISC_R) + HOVER_STAR_R;
    let from = -1;
    let to = -1;
    for (let k = 1; k <= H; k++)
      if (Math.abs(x0 - dist[k]! - HOVER_DISC_X) <= reach) {
        if (from < 0) from = k;
        to = k;
      }
    if (from > 0) items.push({ x0, y, r: HOVER_STAR_R, from, to, w });
  };
  s.pillars.forEach((p, i) => {
    if (p.starDy === undefined || (s.starsTaken ?? []).includes(i) || !knownPillar(p)) return;
    add(p.x0 + (HOVER_PILLAR_W >> 1), (t) => hoverStarY(p, t)!, 4);
  });
  (s.chains ?? []).forEach((c, ci) => {
    const hits = s.chainHits ?? [];
    c.stars.forEach((st, j) => {
      if (!hits.includes(ci * 8 + j)) add(st.x0, () => st.y, 3);
    });
  });
  if (safe) items.length = 0;
  if ((safe || skill) && !s.shield)
    s.pickups?.forEach((u, i) => {
      if (!s.pickupsTaken?.includes(i)) add(u.x0, () => u.y, 9);
    });
  items.sort((a, b) => a.x0 - b.x0);
  // Terminal aim: the middle of the first known gap beyond the horizon (else mid-height: an unseen gap).
  let aim = bottom >> 1;
  const nextAny = s.pillars.find((p) => p.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R)) > dist[H]!);
  const next = nextAny && knownPillar(nextAny) ? nextAny : undefined;
  if (next) {
    aim =
      (next.tightTop ?? hoverGapTop(next, t0 + H)) + ((next.tightTop !== undefined ? next.tightH! : next.gapH) >> 1);
    if (next.gap2Top !== undefined && next.tightTop === undefined)
      aim = (aim + next.gap2Top + ((next.gap2H ?? 0) >> 1)) >> 1;
  }
  const modes: { tight: boolean; tol: number | null }[] = [
    { tight: true, tol: HOVER_CENTRE_TOL[2] - 128 },
    { tight: true, tol: null },
    { tight: false, tol: null },
  ];
  if (safe) modes.reverse();
  for (const mode of modes) {
    const r = beam(mode);
    if (r) return r.map((k) => t0 + k);
  }
  return null;

  function beam(mode: { tight: boolean; tol: number | null }): number[] | null {
    d.set([H, beamWidth, bottom, mode.tol ?? 0, shift, margin, s.y, s.vy, Math.min(9, s.tick - lastTap)]);
    if (items.length > 30) throw Error("items");
    for (let k = 1; k <= H; k++) {
      const b = bands[k],
        o = k * 128;
      const r = mode.tight && b?.tight ? [b.tight] : b?.ranges;
      d[o] = b ? 1 : 0;
      if (r) {
        d[o + 1] = r[0]![0];
        d[o + 2] = r[0]![1];
        d[o + 3] = r[1]?.[0] ?? 0;
        d[o + 4] = r[1]?.[1] ?? 0;
        d[o + 5] = mode.tight ? (b?.centre ?? 0) : 0;
      }
      d[o + 6] = items.length;
      for (let j = 0; j < items.length; j++) {
        let it = items[j]!,
          dx = it.x0 - dist[k]! - HOVER_DISC_X,
          x = o + 7 + 4 * j;
        d[x] = it.to < k ? -1 : it.from > k ? 0 : Math.max(0, 5184 ** 2 - dx * dx);
        d[x + 1] = it.from > k ? -99999 : it.y(t0 + k);
        d[x + 2] = it.w * 100;
      }
    }
    const count = search();
    if (!count) return null;
    const layer = Array.from({ length: count }, (_, i) => ({
      y: result[i * 4]!,
      v: result[i * 4 + 1]!,
      since: result[i * 4 + 2]!,
      score: result[i * 4 + 3]! / 100,
    }));
    // The end of the line: how much of the next known barrier's gap(s) it can still reach by that barrier's entry
    // (falling, or tapping as fast as allowed), then its distance from the aim.
    const nextGaps: [number, number][] = [];
    let nextIn = H;
    if (next) {
      let k = H;
      const enter = next.x0 - (HOVER_DISC_X + (s.discR ?? HOVER_DISC_R));
      let d = dist[H]!;
      let g = s.gates;
      while (g < s.pillars.length && d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R)))
        g++;
      while (d < enter && k < H + 200) {
        d += hoverScrollOf(s, g);
        k++;
      }
      nextIn = k;
      const gt = hoverGapTop(next, t0 + k);
      if (next.tightTop !== undefined)
        nextGaps.push([
          next.tightTop + (s.discR ?? HOVER_DISC_R),
          next.tightTop + (next.tightH ?? 0) - (s.discR ?? HOVER_DISC_R),
        ]);
      nextGaps.push([gt + (s.discR ?? HOVER_DISC_R), gt + next.gapH - (s.discR ?? HOVER_DISC_R)]);
      if (next.gap2Top !== undefined)
        nextGaps.push([
          next.gap2Top + (s.discR ?? HOVER_DISC_R),
          next.gap2Top + (next.gap2H ?? 0) - (s.discR ?? HOVER_DISC_R),
        ]);
    }
    const apexTap = (() => {
      if (!next || next.tightTop === undefined) return -1;
      const mid = next.x0 + (HOVER_PILLAR_W >> 1) - HOVER_DISC_X;
      let k = 0;
      let d = dist[0]!;
      let g = s.gates;
      while (d < mid && k < H + 260) {
        d += hoverScrollOf(s, g);
        while (
          g < s.pillars.length &&
          d > s.pillars[g]!.x0 + HOVER_PILLAR_W - (HOVER_DISC_X - (s.discR ?? HOVER_DISC_R))
        )
          g++;
        k++;
      }
      return k - APEX_TICKS;
    })();
    const apexY = next && next.tightTop !== undefined ? hoverCentreY(next) + ARC : 0;
    const apexReach = (n: { y: number; v: number }): number => {
      if (apexTap <= H) return 0;
      let yd = n.y;
      let vd = n.v;
      for (let k = H + 1; k < apexTap; k++) {
        vd = clampV(vd + HOVER_GRAVITY);
        yd = Math.min(bottom, yd + vd);
      }
      return yd >= apexY - 6 * FP ? 6000 : 0;
    };
    const reachable = (n: { y: number; v: number; since: number }) => {
      if (!nextGaps.length) return 0;
      let yd = n.y;
      let vd = n.v;
      let yu = n.y;
      let vu = n.v;
      let su = n.since;
      for (let k = H + 1; k <= nextIn; k++) {
        vd = clampV(vd + HOVER_GRAVITY);
        yd = Math.min(bottom, yd + vd);
        const tap = su >= PROOF_TAP_GAP;
        vu = tap ? HOVER_IMPULSE : clampV(vu + HOVER_GRAVITY);
        yu = Math.max(s.discR ?? HOVER_DISC_R, yu + vu);
        su = tap ? 1 : su + 1;
      }
      let cover = 0;
      for (const [lo, hi] of nextGaps) cover += Math.max(0, Math.min(hi, yd) - Math.max(lo, yu));
      return cover / FP + apexReach(n);
    };
    let best = -1;
    let bestV = -Infinity;
    layer.forEach((n, i) => {
      // An unseen next gap: keep the saucer high in the sky's middle third with room both ways (a player holds the middle).
      const v =
        safe && (policy === "poise" || policy === "reserve")
          ? n.score * 0.35 - Math.abs(n.y / FP - target) - Math.abs(n.v / FP - descent) * 13
          : safe
            ? n.score * 12 - Math.abs(n.y / FP + (5 * n.v) / FP - target) - Math.abs(n.v / FP - 2) * 3
            : n.score * 1000 + reachable(n) - Math.abs(n.y - aim) / (8 * FP) - Math.abs(n.v) / (16 * FP);
      if (v > bestV) {
        bestV = v;
        best = i;
      }
    });
    const taps: number[] = [];
    let i = best;
    for (let k = H; k >= 1; k--) {
      const n = paths[k * beamWidth + i]!;
      if (n & 1) taps.push(k);
      i = n >> 1;
    }
    return taps.reverse();
  }
}

/**
 * The proof player's tap log on a game's run from `init`: re-plans every REPLAN ticks (and as soon as a barrier or star
 * becomes known) on what it knew PROOF_LAG ticks earlier and plays the plan exactly; when no line survives it keeps the saucer up (a tap whenever falling below the
 * middle, at most every PROOF_TAP_GAP ticks), a run that then ends where it ends.
 */
export function hoverProofTaps(
  game: ArcadeGame<HoverState>,
  init: HoverState,
  beamWidth = PROOF_BEAM,
  delay = 0,
  horizon = 359,
  alternate = 0,
  cadence = 0,
): { taps: number[]; state: HoverState } {
  let rng = salt >>> 0,
    observedGate = -1,
    lag = 15;
  const random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  let scheduled = Infinity;
  safe = false;
  let plan: number[] = [];
  let planned = -100;
  let failed = false;
  let lastTap = -100;

  let s = init;
  const taps: number[] = [];
  // Mask new observations before planning. Re-plan every
  // REPLAN ticks and as soon as anything new (a barrier, a star) becomes known, so nothing waits past the reaction time.
  if (!(horizon > 130 && horizon <= 359.85)) throw Error("outside common view");
  const history = [init];
  if (beamWidth > 1024) throw Error("beam exceeds scratch space");
  const seen = new Set<string>();
  const phases = new Set<number>();
  const ranges = new Map<string, [number, number]>();
  let knownCount = -1;
  while (!game.isOver(s) && s.tick < game.runTicks) {
    const t = s.tick + 1;
    if (policy !== "base" && !safe) {
      const parts = hoverStandardParts(s);
      // Switch on points already earned. No future state is used.
      const waitForCap = policy === "cap" || policy === "retry";
      if (waitForCap ? game.score(s) === 200 : parts.sum - parts.core === 80) {
        safe = true;
        planned = -100;
      }
    }
    if (skill && observedGate !== s.gates) {
      observedGate = s.gates;
      lag = Math.max(
        15,
        Math.ceil(
          (skill.reactionMs[0] + skill.reactionMs[1] * normal() + (random() < skill.lapse ? 150 + 300 * random() : 0)) *
            0.06,
        ),
      );
    }
    const old = history[Math.max(0, s.tick - lag)]!;
    const known = old.distance + horizon * FP;
    // The shortest viewport shows over 506 world units. Reserve the
    // two rows of chips on the right, and one row everywhere else.
    const top = Math.max(0, Math.min((727 - 506) * FP, old.y - 253 * FP));
    const ceiling = (x: number) => top + (x - old.distance > 180 * FP ? 54 : 32) * FP;
    const visible = (x: number, y: number, h = 0) =>
      s.tick >= lag &&
      x - old.distance < horizon * FP &&
      x - old.distance > 32 * FP &&
      y >= ceiling(x) &&
      y + h <= top + 506 * FP;
    const observe = (key: string, ok: boolean) => {
      if (ok) seen.add(key);
      return seen.has(key);
    };
    const pillars: HoverState["pillars"][number][] = s.pillars
      .slice(0, s.gates)
      .map((p) => ({ x0: p.x0, gapTop: 0, gapH: 727 * FP }));
    for (let i = s.gates; i < old.pillars.length; i++) {
      const p = old.pillars[i]!;
      if (p.x0 >= known) break;
      const y = hoverGapTop(p, old.tick);
      const knownRange = (key: string, lo?: number, h?: number) => {
        if (lo === undefined || h === undefined) return null;
        const a = Math.max(ceiling(p.x0), lo),
          b = Math.min(top + 506 * FP, lo + h);
        if (visible(p.x0, a, b - a) && b - a >= 30 * FP) {
          const prior = ranges.get(key);
          if (!prior || b - a > prior[1]) ranges.set(key, [a, b - a]);
          seen.add(key);
        }
        return ranges.get(key);
      };
      const main = knownRange("m" + i, y, p.gapH);
      const split = knownRange("s" + i, p.gap2Top, p.gap2H);
      const tight = p.tightTop !== undefined && observe("t" + i, visible(p.x0, p.tightTop, p.tightH));
      const star =
        p.starDy !== undefined && observe("g" + i, visible(p.x0 + HOVER_PILLAR_W / 2, hoverStarY(p, old.tick)!));
      if (!main && !split && !tight) {
        if (p.x0 < old.distance + 100 * FP) {
          pillars.push({ x0: p.x0, gapTop: 0, gapH: 727 * FP });
          continue;
        }
        break;
      }
      const q = { ...p };
      // A coloured edge reveals a moving gate, but its phase needs a rail
      // marker, both lips and the direction chevron in the delayed image.
      if (p.movePhase !== undefined) {
        const cx = p.x0 + HOVER_PILLAR_W / 2;
        if (
          visible(cx + 3 * FP, y - 6 * FP, p.gapH + 12 * FP) &&
          (visible(cx, p.gapTop - 42 * FP) || visible(cx, p.gapTop + p.gapH + 40 * FP))
        )
          phases.add(i);
        if (!phases.has(i)) {
          delete q.movePhase;
          if (main) q.gapTop = main[0];
        }
      }
      if (!main || main[1] !== p.gapH) {
        [q.gapTop, q.gapH] = main || split || [p.tightTop!, p.tightH!];
        delete q.movePhase;
      }
      if (split) {
        [q.gap2Top, q.gap2H] = split;
      }
      if (!split || !main) {
        delete q.gap2Top;
        delete q.gap2H;
      }
      if (!tight) {
        delete q.tightTop;
        delete q.tightH;
      }
      if (!star || !main) delete q.starDy;
      else if (q.gapH !== p.gapH || (p.movePhase !== undefined && !phases.has(i))) {
        if (!visible(p.x0 + HOVER_PILLAR_W / 2, hoverStarY(p, old.tick)!)) delete q.starDy;
        else q.starDy = hoverStarY(p, old.tick)! - q.gapTop;
      }
      pillars.push(q);
    }
    if (old.chains)
      for (let i = 0; i < old.chains.length; i++) {
        const c = old.chains[i]!;
        for (let j = 0; j < c.stars.length; j++) {
          const u = c.stars[j]!;
          if (u.x0 >= known || u.x0 <= old.distance + 32 * FP) continue;
          observe("c" + i + "-" + j, visible(u.x0, u.y));
        }
      }
    const pickups = s.pickups?.map((u, i) =>
      (safe || !!skill) && observe("p" + i, visible(u.x0, u.y)) ? u : { after: -1, x0: Infinity, y: 0 },
    );
    const count = seen.size + phases.size;
    // Fixed, alternating or staggered cadence. The stagger depends only
    // on the previous planning time. No path or tap data is supplied.
    const interval = cadence
      ? 6 + ((Math.imul(planned + 101, cadence) >>> 12) % 23)
      : alternate && Math.floor(s.tick / 90) % 2
        ? alternate
        : REPLAN;
    // Prefix inputs come only from this seed’s delayed baseline run.
    const reuse = (policy === "poise" || policy === "reserve" || policy === "retry" || policy === "rescue") && !safe;
    if (!reuse && s.tick >= delay && (s.tick - planned >= interval || failed || count !== knownCount)) {
      knownCount = count;
      const chains = s.chains?.map((c, i) => ({
        ...c,
        stars: c.stars.map((u, j) => (seen.has("c" + i + "-" + j) ? u : { x0: Infinity, y: 0 })),
      }));
      const p = planProof(
        { ...s, pillars, ...(chains ? { chains } : {}), ...(pickups ? { pickups } : {}) },
        lastTap,
        known,
        beamWidth,
      );
      failed = p === null;
      if (p) {
        if (skill && scheduled > s.tick + 5) {
          const error = Math.round(normal() * skill.timingSdMs * 0.06) + (random() < skill.mistake ? 6 : 0);
          scheduled = Math.max(t, lastTap + 9, (p[0] ?? Infinity) + error);
        }
        plan = p;
        planned = s.tick;
      }
    }
    let tap = plan.includes(t) && t - lastTap >= PROOF_TAP_GAP;
    // No line survives: keep the saucer up (the old plan past its end, a tap whenever it falls below the middle).
    if (failed && !plan.some((x) => x >= t) && t - lastTap >= PROOF_TAP_GAP && s.vy >= 0 && s.y > hoverBottom(s) >> 1)
      tap = true;
    if (reuse) tap = prefix.includes(t);
    if (skill) {
      if (scheduled !== Infinity) tap = t >= scheduled && t - lastTap >= 9;
      else if (!failed) tap = false;
      if (tap) {
        scheduled = Infinity;
        planned = -100;
      }
    }
    if (tap) {
      lastTap = t;
      taps.push(t);
    }
    s = game.step(s, tap) as HoverState;
    history.push(s);
  }
  return { taps, state: s };
}

// One layer per tick. Each node stores y, velocity, ticks since tap,
// collected-item cursor, utility, and the encoded predecessor and input.
// Bound the search by keeping one best node per motion bucket.
const marks = new Int32Array(1 << 21),
  slots = new Int32Array(1 << 21);
const first = new Int32Array(2048 * 6),
  second = new Int32Array(2048 * 6);
let epoch = 0;
function search() {
  const horizon = d[0]!,
    limit = d[1]!,
    bottom = d[2]!,
    tol = d[3]!,
    shift = d[4]!,
    margin = d[5]!;
  let n = 1,
    prev = first,
    out = second;
  prev.set([d[6]!, d[7]!, d[8]!, 0, 0, 0]);
  for (let k = 1; k <= horizon; k++) {
    const b = 128 * k;
    let m = 0;
    epoch++;
    for (let i = 0; i < n; i++) {
      const j = 6 * i;
      for (let t = 0; t <= (prev[j + 2]! >= 9 ? 1 : 0); t++) {
        const v = t ? -1664 : Math.min(2304, prev[j + 1]! + 90),
          y = prev[j]! + v;
        if (y <= 3968 || y >= bottom - 3968) continue;
        let score = prev[j + 4]! - t,
          done = prev[j + 3]!;
        const since = t ? 1 : Math.min(9, prev[j + 2]! + 1);
        if (d[b]!) {
          if ((y < d[b + 1]! + margin || y > d[b + 2]! - margin) && (y < d[b + 3]! + margin || y > d[b + 4]! - margin))
            continue;
          if (safe) {
            const clearance = Math.max(Math.min(y - d[b + 1]!, d[b + 2]! - y), Math.min(y - d[b + 3]!, d[b + 4]! - y));
            score += Math.min(8, clearance >> 9);
          }
          if (d[b + 5]!) {
            const dv = Math.abs(y - d[b + 5]!);
            if (tol > 0 && dv > tol) continue;
            score -= (dv > 1408 ? 120 : 0) + (dv > 2432 ? 60 : 0);
          }
        }
        while (done < d[b + 6]!) {
          const z = b + 7 + 4 * done;
          if (d[z]! < 0) {
            done++;
            continue;
          }
          const diff = y - d[z + 1]!;
          if (diff * diff > d[z]!) break;
          score += d[z + 2]!;
          done++;
        }
        const key = (((y >> shift) * 64 + Math.trunc((v + 1664) / 90)) * 32 + done) & 2097151;
        if (marks[key]! !== epoch) {
          marks[key] = epoch;
          slots[key] = 6 * m++;
        } else if (out[slots[key]! + 4]! >= score) continue;
        const index = slots[key]!;
        out[index] = y;
        out[index + 1] = v;
        out[index + 2] = since;
        out[index + 3] = done;
        out[index + 4] = score;
        out[index + 5] = 2 * i + t;
      }
    }
    if (!m) return 0;
    // Evenly sample the frontier in stable discovery order.
    if (m > limit) {
      let rem = 0,
        pos = 0;
      for (let j = 0; j < m; j++) {
        rem += limit;
        if (rem >= m) {
          rem -= m;
          for (let a = 0; a < 6; a++) out[pos++] = out[6 * j + a]!;
        }
      }
      m = limit;
    }
    n = m;
    for (let j = 0; j < n; j++) paths[k * limit + j] = out[6 * j + 5]!;
    const tmp = prev;
    prev = out;
    out = tmp;
  }
  for (let i = 0; i < n; i++) {
    result[4 * i] = prev[6 * i]!;
    result[4 * i + 1] = prev[6 * i + 1]!;
    result[4 * i + 2] = prev[6 * i + 2]!;
    result[4 * i + 3] = prev[6 * i + 4]!;
  }
  return n;
}
