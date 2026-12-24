/**
 * Player kits (scripts/puzzle-fairness/kit.ts) for the games of 18 Dec 2026 that had none (24 Dec 2026, the fix list
 * sweep): Ball Tracker as a Logic puzzle (btRev 11 and later), Three Cups, and Turntable's gear train (ringsRev 5 and
 * later; its older concentric rings keep the kit in kits-pattern.ts). Each answer is the log the phone sends, graded by
 * gradeAnswer. The paces are my guesses, written down so a figure can be read against them; nothing is tuned.
 * Script-only: floats and Math are fine.
 */
import { btlBoard, btlDealOf, btlGroups, btlHome, btlSolve, btlTap, encodeBtl, type BtlAction } from "../../src/lib/duel/ballTrackLogic";
import { encodeCupsLog, type CupsPuzzleData } from "../../src/lib/duel/cups";
import { encodeGear, gearDealOf, gearPickable, gearSolution, gearSolved, gearTrain, gearTurn, type GearAction } from "../../src/lib/duel/ringsGear";
import type { PuzzleData } from "../../src/lib/duel/types";
import { cupsKitLog, cupsKitPicks } from "../cups-kits";
import { atLevel, thinkMs, type Play, type PuzzleKit, type Rng, type Skill, type SpamPlay, type Step } from "./kit";

/* ------------------------------------------------------------------ Ball Tracker */

/** Seconds: reading the board before a Go, each paddle set, and pressing Go. */
const BT = { plan: 6, tap: 0.7, go: 0.5 };
/** The paddles are locked while a Go's marbles run, ms: BallTrackLogicStage's BT_MARBLE_S (0.6 s a marble) and 0.15 s. */
const btRunMs = (marbles: number) => Math.round((marbles * 0.6 + 0.15) * 1000);

/**
 * Plans a start that sends every marble home and sets it, one paddle at a time; at the error rate a paddle is set wrong,
 * the Go misses, and (the chosen start comes back) the player plans again from there.
 */
export const balltrackKit: PuzzleKit = {
  type: "balltrack",
  nothing: () => "",
  spam(p, rng, limitMs) {
    const deal = btlDealOf(p as never)!;
    const n = btlBoard(deal.level).s.length;
    const taps: BtlAction[] = [];
    // Four random taps, Go, the marbles' run, and again until the buzzer.
    for (let t = 300; t < limitMs; t += btRunMs(deal.colours.length)) {
      for (let k = 0; k < 4; k++, t += 200) taps.push({ k: "t", i: rng.below(n), t });
      taps.push({ k: "g", t });
    }
    return [
      { label: "random-taps", answer: encodeBtl(taps) },
      { label: "go-at-once", answer: encodeBtl([{ k: "g", t: 300 }]) },
    ];
  },
  play(p, rng, base) {
    const deal = btlDealOf(p as never);
    if (!deal) return { steps: [] };
    const skill = atLevel(base, p);
    const b = btlBoard(deal.level);
    const cfg = deal.start.slice();
    const log: BtlAction[] = [];
    const steps: Step[] = [];
    let t = 0;
    for (let go = 0; go < 12; go++) {
      const want = btlSolve(b, cfg, deal.colours);
      if (!want) break;
      t += thinkMs(rng, BT.plan, skill);
      for (const g of btlGroups(b)) {
        const planned = (cfg[g]! & 1) !== (want.solution[g]! & 1);
        if (planned === rng.chance(skill.err)) continue;
        t += thinkMs(rng, BT.tap, skill);
        btlTap(b, cfg, g);
        log.push({ k: "t", i: g, t });
        steps.push({ answer: encodeBtl(log), atMs: t });
      }
      t += thinkMs(rng, BT.go, skill);
      log.push({ k: "g", t });
      steps.push({ answer: encodeBtl(log), atMs: t });
      if (btlHome(b, cfg, deal.colours) === deal.colours.length) break;
      t += btRunMs(deal.colours.length);
    }
    return { steps, timed: true };
  },
};

/* ------------------------------------------------------------------ Three Cups */

/** Three Cups' own kit players (scripts/cups-kits.ts), one per skill. */
export const cupsKit: PuzzleKit = {
  type: "cups",
  nothing: () => encodeCupsLog([]),
  spam(p, rng) {
    const seed = rng.below(1 << 30);
    return (["random", "spam"] as const).map((kit): SpamPlay => ({ label: kit === "spam" ? "leftmost-at-once" : "random-cups", answer: cupsKitLog(p as CupsPuzzleData, kit, seed) }));
  },
  play(p, rng, skill) {
    const picks = cupsKitPicks(p as CupsPuzzleData, skill.level, rng.below(1 << 30));
    return { steps: picks.map((pick, i) => ({ answer: encodeCupsLog(picks.slice(0, i + 1)), atMs: pick.t })), timed: true };
  },
};

/* ------------------------------------------------------------------ Turntable's gear train */

/** Seconds to work out one turn: every ring it touches moves the other way. */
const GEAR_BASE = 3;

export const isGearDeal = (p: PuzzleData): boolean => gearDealOf(p as never) !== null;

export function gearSpam(p: PuzzleData, rng: Rng, limitMs: number): SpamPlay[] {
  const train = gearTrain(gearDealOf(p as never)!.level);
  const rings = train.rings.map((_, i) => i).filter((i) => gearPickable(train, i));
  const log = (pick: (k: number) => number): string => {
    const out: GearAction[] = [];
    for (let t = 300, k = 0; t < limitMs; t += 300, k++) out.push({ k: rng.chance(0.5) ? "l" : "r", i: pick(k), t });
    return encodeGear(out);
  };
  return [
    { label: "random-turns", answer: log(() => rng.pick(rings)) },
    { label: "rings-in-order", answer: log((k) => rings[k % rings.length]!) },
  ];
}

/** Turns a shortest line's rings; at the error rate it turns another ring, then undoes it on the next action. */
export function gearPlay(p: PuzzleData, rng: Rng, base: Skill): Play {
  const deal = gearDealOf(p as never)!;
  const skill = atLevel(base, p);
  const train = gearTrain(deal.level);
  const rings = train.rings.map((_, i) => i).filter((i) => gearPickable(train, i));
  let pos = deal.start.slice();
  const log: GearAction[] = [];
  const steps: Step[] = [];
  let t = 0;
  const push = (a: GearAction) => {
    log.push(a);
    steps.push({ answer: encodeGear(log), atMs: t });
  };
  for (let guard = 0; guard < 120 && !gearSolved(pos); guard++) {
    const next = gearSolution(train, pos)?.[0];
    if (!next) break;
    t += thinkMs(rng, GEAR_BASE, skill);
    if (rng.chance(skill.err)) {
      const i = rng.pick(rings.filter((r) => r !== next.ring));
      push({ k: "r", i, t });
      if (gearSolved(gearTurn(train, pos, i, 1))) break;
      t += thinkMs(rng, GEAR_BASE * 0.5, skill);
      push({ k: "u", t });
      continue;
    }
    pos = gearTurn(train, pos, next.ring, next.dir);
    push({ k: next.dir > 0 ? "r" : "l", i: next.ring, t });
  }
  return { steps, timed: true };
}
