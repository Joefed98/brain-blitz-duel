/** Checkout checkoutRev 5 (src/lib/duel/checkoutWedges.ts, checkoutWedges.server.ts). */
import { CHECKOUT_STANDARD, checkoutDartLabel, checkoutDartValue, checkoutOptions, decodeCheckoutDarts, type CheckoutDart } from "../../src/lib/duel/checkout";
import {
  CHECKOUT_OPEN,
  CHECKOUT_WEDGES_LEVELS,
  checkoutBlame,
  checkoutCloses,
  checkoutLogDone,
  checkoutLookahead,
  checkoutPath,
  checkoutScore,
  checkoutWays,
  replayCheckoutLog,
  type CheckoutBoardPuzzle,
} from "../../src/lib/duel/checkoutWedges";
import { checkoutNothingBlocks, checkoutTraps } from "../../src/lib/duel/checkoutWedges.server";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { CheckoutPuzzleData, PuzzleData } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, type Draft } from "./lib";

const ev = (d: CheckoutDart) => `${d.wedge}:${d.ring}`;
/** A log grown one event at a time, evenly paced to end at `endMs`. */
const paced = (events: readonly string[], endMs: number): Draft[] => events.map((_, i) => ({ answer: events.slice(0, i + 1).join(","), atMs: Math.round(((i + 1) * endMs) / events.length) }));

/** The fewest darts for the round found by trying every way at every target, not by the stored sums. */
function fewestByAll(p: CheckoutBoardPuzzle): number {
  const memo = new Map<string, number>();
  const walk = (k: number, all: number, treble: number): number => {
    if (k === p.stages.length) return 0;
    const key = `${k}.${all}.${treble}`;
    let best = memo.get(key);
    if (best === undefined) {
      best = Infinity;
      for (const w of checkoutWays(p, k, { all, treble })) best = Math.min(best, w.darts.length + walk(k + 1, w.closed.all, w.closed.treble));
      memo.set(key, best);
    }
    return best;
  };
  return walk(0, 0, 0);
}

export function checkoutSection(): void {
  // The page's worked Normal deal.
  const w = (n: number) => CHECKOUT_STANDARD.indexOf(n as never);
  const worked: CheckoutBoardPuzzle = { closing: "finish", stages: [40, 56, 8, 81, 36].map((target, i) => ({ wedges: [...CHECKOUT_STANDARD], target, maxDarts: [1, 2, 1, 3, 1][i]!, finish: 2 as const })) };
  const D = (n: number) => `${w(n)}:2`;
  const T = (n: number) => `${w(n)}:3`;
  const good = [D(20), T(12), D(10), D(4), T(19), D(12), D(18)];
  ok(checkoutLogDone(worked, good.join(",")) && replayCheckoutLog(worked, good.join(",")).thrown === 7, "Checkout: the page's route finishes the worked deal in seven darts");
  eq(fewestByAll(worked), 7, "Checkout: seven is the worked deal's fewest");
  const trapped = replayCheckoutLog(worked, [D(20), T(16), D(4)].join(","));
  const blame = checkoutBlame(worked, trapped)!;
  ok(blame && blame.target === 1 && blame.blocked === 2 && replayCheckoutLog(worked, [D(20), ...blame.better.map(ev), D(4)].join(",")).done === 3, "Checkout: T16 and D4 on 56 are blamed for the 8, with a way that keeps D4");
  eq(checkoutBlame(worked, replayCheckoutLog(worked, [D(20), T(12), D(10)].join(","))), null, "Checkout: a round that only ran out of time blames nothing");

  for (const level of LEVELS) {
    const spec = CHECKOUT_WEDGES_LEVELS[level];
    const seeds = FULL ? 200 : 24;
    let reach = 0;
    let traps = 0;
    let proved = 0;
    let stuck = 0;
    let slowest = 0;
    for (let n = 0; n < seeds; n++) {
      const p = deal<CheckoutPuzzleData>("checkout", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Checkout ${level} ${n}`;
      const route = p.routes!.map((r, i) => decodeCheckoutDarts(r, p.stages[i]!.maxDarts));
      const darts = route.flat();
      const min = p.minDarts!.reduce((a, b) => a + b, 0);
      eq([p.checkoutRev, p.stages.length, puzzleTimeLimitMs(q), p.closing], [5, level === "easy" ? 3 : 5, 90_000, spec.closing], `${at}: stamp, targets, clock, closing`);
      ok(p.stages.every((s) => s.wedges.join() === p.stages[0]!.wedges.join() && !s.bigFinish && (s.exactDarts === true) === (spec.exact === true) && (s.anyRing === true) === (spec.anyRing === true)), `${at}: one board, the level's finish, no big finishes`);
      ok(level === "easy" ? p.stages.every((s) => s.maxDarts === 3) : p.stages.every((s) => s.maxDarts >= 1 && s.maxDarts <= 3), `${at}: one to three darts`);
      if (level === "normal") ok(p.stages[0]!.maxDarts === 1, `${at}: opens with a one-dart target`);
      const board = p.stages[0]!.wedges;
      ok(level === "easy" || level === "normal" ? board.join() === CHECKOUT_STANDARD.join() : new Set(board.map(Math.abs)).size === 20 && board.filter((v) => v < 0).length === (level === "expert" ? 2 : 0), `${at}: the level's board`);
      // The route is thrown in the round's proved fewest, with no bust.
      const run = replayCheckoutLog(p, darts.map(ev).join(","));
      ok(run.done === p.stages.length && run.thrown === min && run.busts === 0, `${at}: the stored route finishes in ${min} without a bust`);
      if (level === "easy" || level === "normal" || n < 2) eq(fewestByAll(p), min, `${at}: no way through uses fewer`);
      const t = checkoutTraps(p, route);
      traps += t.length;
      ok(level === "easy" ? checkoutNothingBlocks(p) : t.length >= spec.traps, `${at}: ${t.length} traps`);
      const { pub } = splitPuzzle(q) as unknown as { pub: CheckoutPuzzleData };
      ok(pub.routes === undefined && pub.minDarts === undefined && pub.closing === spec.closing, `${at}: the phone never gets the route`);
      if (gradePlay(q, paced(darts.map(ev), 60_000)).score === 200) reach++;
      ok(60_000 / min >= 5000, `${at}: ${Math.round(60_000 / min)} ms a dart is a human pace`);
      // A trap sprung: the finish is blamed, and what it offers instead works.
      if (t.length) {
        const k = t[0]!;
        const before = replayCheckoutLog(p, route.slice(0, k).flat().map(ev).join(","));
        const look = checkoutLookahead(20_000);
        const bad = checkoutWays(p, k, before.closed).find((x) => x.darts.length === route[k]!.length && checkoutPath(p, k + 1, x.closed, look) === "none")!;
        const log = [...route.slice(0, k).flat(), ...bad.darts].map(ev);
        stuck++;
        const t0 = performance.now();
        const b = checkoutBlame(p, replayCheckoutLog(p, log.join(",")));
        slowest = Math.max(slowest, performance.now() - t0);
        if (b) {
          proved++;
          ok(b.target === k && checkoutPath(p, k + 1, b.better.reduce((c, d, i) => checkoutCloses(spec.closing, c, d, i === b.better.length - 1), before.closed), checkoutLookahead(20_000)) !== "none", `${at}: the trap at target ${k + 1} is named, with a way that works`);
        }
      }
      if (n >= 8) continue;
      // A dart into a closed wedge: nothing scored, a dart gone, no bust.
      const first = route[0]!;
      const last = first[first.length - 1]!;
      const shut = replayCheckoutLog(p, [...first, { ...last }].map(ev).join(","));
      ok(shut.darts[0]?.value === 0 && shut.left === p.stages[1]!.target && shut.busts === 0 && shut.thrown === first.length + 1, `${at}: a closed wedge scores nothing and uses a dart`);
      // Undo gives the dart back; it never reaches a target already out.
      eq(replayCheckoutLog(p, [...first.map(ev), ev(last), "u", "u"].join(",")), replayCheckoutLog(p, first.map(ev).join(",")), `${at}: undo stops at the current target`);
      // A reset reopens the board and keeps the darts; clearing the same target again pays no more.
      const reset = replayCheckoutLog(p, [...first.map(ev), "R"].join(","));
      ok(reset.done === 0 && reset.best === 1 && reset.closed.all === 0 && reset.closed.treble === 0 && reset.thrown === first.length, `${at}: reset round`);
      const once = gradePlay(q, [{ answer: first.map(ev).join(","), atMs: 5000 }], false).score;
      const loop = [...first.map(ev), "R"];
      eq(gradePlay(q, paced([...loop, ...loop, ...loop, ...first.map(ev)], 5000 * 7), false).score <= once, true, `${at}: resets earn nothing twice`);
      ok(once >= 24 && once <= 26, `${at}: one target at the buzzer (${once})`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
      // One more dart than the fewest, a bust, and slow: each takes its own points.
      const spare = gradePlay(q, paced([...first.map(ev), "R", ...darts.map(ev)], 60_000));
      ok(partsAdd(spare) && spare.score === Math.min(199, Math.round(185 + 15 * Math.max(0, 1 - first.length / (0.5 * min)))), `${at}: ${first.length} more darts (${spare.score})`);
      const busting = level === "easy" ? null : checkoutOptions(p.stages[0]!).find((d) => checkoutDartValue(p.stages[0]!, d) > p.stages[0]!.target);
      if (busting) {
        const bust = gradePlay(q, paced([ev(busting), ...darts.map(ev)], 60_000));
        ok(bust.extra["busts"] === 1 && bust.score === Math.round(182.5 + 15 * (1 - 1 / (0.5 * min)) + 1e-9), `${at}: a bust costs 2½ and its dart (${bust.score})`);
      }
    }
    ok(reach === seeds, `Checkout ${level}: 200 on every deal (${reach} of ${seeds})`);
    ok(proved === stuck, `Checkout ${level}: every sprung trap is explained (${proved} of ${stuck})`);
    console.log(`  checkout ${level}: 200 on ${reach}/${seeds}, ${(traps / seeds).toFixed(1)} traps a round, a trap explained in ${slowest.toFixed(0)} ms at most`);
  }
  // Harder closings, undone and bust.
  const hard: CheckoutBoardPuzzle = { ...worked, closing: "treble" };
  const twice = replayCheckoutLog(hard, [D(20), T(12), T(12)].join(","));
  ok(twice.darts[1]?.value === 0 && replayCheckoutLog(hard, [D(20), T(12), `${w(12)}:1`].join(",")).left === 8, "Checkout: on Hard a scoring treble closes its ring alone");
  const undone = replayCheckoutLog(hard, [D(20), T(12), "u"].join(","));
  ok(undone.closed.treble === 0 && undone.thrown === 1, "Checkout: undo reopens what the dart closed, and the dart no longer counts");
  const bust = replayCheckoutLog(hard, [D(20), T(12), T(19)].join(","));
  ok(bust.busts === 1 && bust.closed.treble === 0 && bust.thrown === 3 && bust.left === 56 && bust.darts.length === 0, "Checkout: a bust reopens the target's setups; its darts still count");
  const every: CheckoutBoardPuzzle = { ...worked, closing: "every" };
  ok(checkoutScore(every.stages[1]!, checkoutCloses("every", CHECKOUT_OPEN, { wedge: w(12), ring: 3 }, false), { wedge: w(12), ring: 1 }) === 0, "Checkout: on Expert every scoring dart closes its wedge");
  ok(replayCheckoutLog(worked, [D(20), `${w(1)}:1`, `${w(1)}:1`, `${w(1)}:1`].join(",")).thrown === 3, "Checkout: no dart past the allowance");
  ok(checkoutDartLabel(worked.stages[0]!, { wedge: 20, ring: 2 }) === "Bull" && replayCheckoutLog({ closing: "finish", stages: [{ ...worked.stages[0]!, target: 50 }, worked.stages[1]!] }, "20:2,20:1").darts[0]?.value === 0, "Checkout: finishing on the bull closes the outer bull too");
}
