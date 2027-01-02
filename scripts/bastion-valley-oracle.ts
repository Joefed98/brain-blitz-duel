/**
 * Iron Wall bastionRev 8's player (22 Dec 2026; docs/arcade-standard/bastion.md "bastionRev 8"): reads the field as a
 * person would (the tanks on screen, their roads and their charging cannons), leads its shots, and picks between killing,
 * stopping and silencing. With steady hands (PROOF_HANDS) it is the deal's proof run; with a person's errors it is the
 * band tool's bot. Shared by scripts/bastion-valley-deal.ts, -bands.ts and -check.ts. Script-only.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BT2_INPUT_FIRE, BT2_INPUT_RELOAD, BT2_INPUT_TAP, BT2_MAG, BT2_RELOAD_TICKS, type BastionLadderLevel } from "../src/lib/arcade/bastionTank";
import { bastionValleyGamesOf, valleyFlight, valleyOpen, valleyOpenTakes, valleySet, valleyStep, valleyTankRects, VALLEY_LENGTH, type ValleyRect, type ValleyState, type ValleyTank } from "../src/lib/arcade/bastionValley";

export interface ValleyHands {
  /** Ticks from one shot to the next: finding the tank, dragging and lifting. */
  shot: number;
  /** Ticks a tank is on screen before it is first shot at. */
  see: number;
  /** Aim error in px (sd), each way, and the share of green-zone taps that miss. */
  aim: number;
  slip: number;
  /** false: never aims at tracks or turrets (hull shots only). */
  parts: boolean;
  /** Ticks reckoned for each shell when weighing what can be killed in time. */
  reckon: number;
}
/** The proof run's: a shot every 0.45 s at most, a third of a second to see a tank. */
export const PROOF_HANDS: ValleyHands = { shot: 27, see: 20, aim: 0, slip: 0, parts: true, reckon: 42 };

/** A person's hands at each skill: the band tool's (hull: the same hands that never aim at tracks or turrets). */
export const VALLEY_SKILLS: Readonly<Record<"weak" | "average" | "good" | "great" | "near" | "elite" | "perfect", ValleyHands>> = {
  weak: { shot: 66, see: 40, aim: 13, slip: 0.6, parts: true, reckon: 100 },
  average: { shot: 54, see: 30, aim: 9, slip: 0.4, parts: true, reckon: 80 },
  good: { shot: 44, see: 24, aim: 7, slip: 0.25, parts: true, reckon: 62 },
  great: { shot: 36, see: 18, aim: 5, slip: 0.12, parts: true, reckon: 50 },
  near: { shot: 33, see: 16, aim: 4, slip: 0.08, parts: true, reckon: 46 },
  elite: { shot: 30, see: 15, aim: 3, slip: 0.05, parts: true, reckon: 42 },
  perfect: PROOF_HANDS,
};

const isOpen = (t: ValleyTank, part: "tracks" | "turret") => valleyOpen(t, part);
type Part = "tracks" | "hull" | "turret";
const mid = (a: number, b: number) => Math.floor((a + b) / 2);

/** Fire at (x, y) now, nothing else: what the shell does. */
function trial(s: ValleyState, x: number, y: number): ValleyState {
  let n = valleyStep(s, { t: s.tick + 1, k: BT2_INPUT_FIRE, a: x, b: y, c: 0, d: 0 });
  const at = s.tick + 1 + valleyFlight(y);
  while (n.tick < at && !n.ended) n = valleyStep(n, null);
  return n;
}
/** Where a tank's part will be when a shell aimed there now lands, and a point on it no nearer tank covers. */
function aimAt(s: ValleyState, i: number, part: Part): { x: number; y: number } | null {
  const now = s.tanks.find((t) => t.i === i)!;
  let r: ValleyRect = valleyTankRects(now)[part];
  let y = mid(r[1], r[3]);
  let ahead: ValleyState = s;
  for (let k = 0; k < 2; k++) {
    const at = s.tick + 1 + valleyFlight(y);
    if (at < ahead.tick) ahead = s;
    while (ahead.tick < at && !ahead.ended) ahead = valleyStep(ahead, null);
    const t = ahead.tanks.find((x) => x.i === i);
    if (!t) return null;
    r = valleyTankRects(t)[part];
    y = mid(r[1], r[3]);
  }
  const before = s.tanks.find((t) => t.i === i)!;
  const w = r[2] - r[0];
  for (const f of [0.5, 0.25, 0.75, 0.1, 0.9]) {
    const x = Math.round(r[0] + w * f);
    if (x < 0 || x > 390) continue;
    const n = trial(s, x, y);
    const t = n.tanks.find((q) => q.i === i);
    if (part === "hull" ? !t || t.hp < before.hp : t && (part === "tracks" ? t.tracks === 0 : t.gun === 0)) return { x, y };
  }
  return null;
}

/** Shells a tank still takes (bastionRev 9: two points a shell through an open part; 10: three). */
const shells = (s: ValleyState, t: ValleyTank): number => (s.rev >= 9 && (isOpen(t, "tracks") || isOpen(t, "turret")) ? Math.ceil(t.hp / valleyOpenTakes(s.rev)) : t.hp);
/** The next shot worth taking, or null. */
function choose(s: ValleyState, seen: ReadonlyMap<number, number>, h: ValleyHands): { x: number; y: number } | null {
  // The field once the shells in the air have landed.
  let after = s;
  const last = Math.max(0, ...s.shells.map((x) => x.at));
  while (after.tick < last && !after.ended) after = valleyStep(after, null);
  const list = after.tanks
    .filter((t) => s.tanks.some((q) => q.i === t.i) && s.tick - (seen.get(t.i) ?? s.tick) >= h.see)
    .map((t) => {
      const breach = t.tracks ? (VALLEY_LENGTH[t.road]! * 256 - t.d) / t.v : Number.POSITIVE_INFINITY;
      const shot = t.gun ? t.fireAt - after.tick : Number.POSITIVE_INFINITY;
      return { t, breach, shot, due: Math.min(breach, shot) };
    })
    .sort((a, b) => a.due - b.due || a.t.hp - b.t.hp);
  // Can everything be killed before it hurts, in this order? If not, buy time on the first.
  const wants: { t: ValleyTank; part: Part }[] = [];
  let clock = 30;
  let late = false;
  for (const e of list) {
    clock += shells(s, e.t) * h.reckon;
    if (clock > e.due) late = true;
  }
  for (const e of list) {
    const kill = 30 + shells(s, e.t) * h.reckon;
    if (h.parts && e.t.hp > 1 && Number.isFinite(e.due) && (late || kill > e.due)) wants.push({ t: e.t, part: e.shot <= e.breach ? "turret" : "tracks" });
    // bastionRev 9: an open part first (double), and a tough tank opened up before its hull is worn down.
    if (s.rev >= 9 && isOpen(e.t, "tracks")) wants.push({ t: e.t, part: "tracks" });
    if (s.rev >= 9 && isOpen(e.t, "turret")) wants.push({ t: e.t, part: "turret" });
    if (s.rev >= 9 && h.parts && e.t.hp >= 4) wants.push({ t: e.t, part: e.t.gun ? "turret" : "tracks" });
    wants.push({ t: e.t, part: "hull" });
  }
  for (const w of wants) {
    const p = aimAt(s, w.t.i, w.part);
    if (p) return p;
  }
  return null;
}

/** A whole run: its inputs and the state it ends on. */
export function valleyRun(seed: number, level: BastionLadderLevel, h: ValleyHands, rand: () => number = () => 0.5, rev: number = 8): { events: ArcadeInputEvent[]; state: ValleyState } {
  const game = bastionValleyGamesOf(rev)[level];
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const seen = new Map<number, number>();
  let ready = 0;
  let tapAt = -1;
  let reload = -1;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const px = (v: number, hi: number) => Math.max(0, Math.min(hi, Math.round(v + (h.aim ? gauss() * h.aim : 0))));
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    for (const q of s.tanks) if (!seen.has(q.i)) seen.set(q.i, s.tick);
    let input: ArcadeInputEvent | null = null;
    if (s.reloadAt >= 0) {
      if (s.reloadAt !== reload) {
        reload = s.reloadAt;
        const zone = valleySet(level, rev).zoneW;
        const good = s.zone + zone / 2;
        tapAt = s.reloadAt + Math.round(((h.slip && rand() < h.slip ? s.zone + zone * 1.6 : good) * BT2_RELOAD_TICKS) / 1000);
      }
      if (t >= tapAt && s.reloadTap === 0) input = { t, k: BT2_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 };
    } else if (t >= ready && s.cool <= 1 && s.mag > 0) {
      const p = choose(s, seen, h);
      if (p) {
        input = { t, k: BT2_INPUT_FIRE, a: px(p.x, 390), b: px(p.y, 720), c: 0, d: 0 };
        ready = t + h.shot;
      } else {
        if (s.mag < BT2_MAG && s.shells.length === 0) input = { t, k: BT2_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 };
        ready = t + 6;
      }
    }
    if (input) events.push(input);
    s = game.step(s, input);
  }
  return { events, state: s };
}
