/** Counterweight balanceRev 6 (src/lib/duel/balanceShared.ts, balanceShared.server.ts). */
import { balanceTorque, scalePegs } from "../../src/lib/duel/balance";
import {
  BALANCE_SHARED_LEVELS,
  BALANCE_SHARED_SPARE_HANGS,
  balanceGroupPar,
  balanceGroupScales,
  balanceSharedLevel,
  balanceSharedPar,
  balanceSharedSolution,
  replayBalanceShared,
  type BalanceSharedPuzzle,
} from "../../src/lib/duel/balanceShared";
import { balanceDeadEnds, balanceHangSet, balanceSets, balanceSharings } from "../../src/lib/duel/balanceShared.server";
import { evaluateChallenge, PRACTICE_CHALLENGES } from "../../src/lib/duel/practiceChallenges";
import { puzzleTimeLimitMs } from "../../src/lib/duel/registry";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { BalanceScale, PuzzleData } from "../../src/lib/duel/types";
import { deal, eq, FULL, gradePlay, LEVELS, ok, partsAdd, type Draft } from "./lib";

const paced = (events: readonly string[], endMs: number): Draft[] => events.map((_, i) => ({ answer: events.slice(0, i + 1).join(","), atMs: Math.round(((i + 1) * endMs) / events.length) }));

/** Which sets of the tray level a scale, by hanging every set every way (slow, and nothing shared with the deal's solver). */
function setsByHand(scale: BalanceScale, tray: readonly number[]): number[] {
  const free = Array.from({ length: scalePegs(scale) }, (_, p) => p).filter((p) => !scale.fixed.some((f) => f.peg === p));
  const found = new Set<number>();
  const at: (number | null)[] = tray.map(() => null);
  const go = (k: number, set: number) => {
    if (k === tray.length) {
      const t = balanceTorque({ ...scale, tray: [...tray] }, at);
      if (t.left === t.right) found.add(set);
      return;
    }
    go(k + 1, set);
    for (const p of free) {
      if (at.includes(p)) continue;
      at[k] = p;
      go(k + 1, set | (1 << k));
      at[k] = null;
    }
  };
  go(0, 0);
  return [...found].sort((a, b) => a - b);
}

const heavyweight = PRACTICE_CHALLENGES.find((c) => c.id === "balance.heavyweight")!;

export function balanceSection(): void {
  for (const level of LEVELS) {
    const spec = BALANCE_SHARED_LEVELS[level];
    const seeds = FULL ? 200 : 24;
    let reach = 0;
    let wrongSplits = Infinity;
    const dead: number[] = [];
    for (let n = 0; n < seeds; n++) {
      const p = deal<BalanceSharedPuzzle>("balance", level, n);
      const q = p as unknown as PuzzleData;
      const at = `Counterweight ${level} ${n}`;
      eq([p.balanceRev, p.groups.length, p.scales.length, puzzleTimeLimitMs(q), p.speedFullByS, p.hideBalance === true], [6, spec.groups, spec.groups * spec.scales, spec.clockS * 1000, spec.fullByS, spec.hide === true], `${at}: stamp, groups, scales, clocks, readout`);
      const { pub } = splitPuzzle(q) as unknown as { pub: BalanceSharedPuzzle };
      ok(pub.solutions === undefined && pub.groups.every((g) => Object.keys(g).every((k) => ["scales", "tray", "limit", "spare"].includes(k))), `${at}: the phone never gets the sharing or which weight is the spare`);
      eq(balanceSharedLevel(replayBalanceShared(p, "")), 0, `${at}: no scale starts level`);
      p.groups.forEach((group, g) => {
        const scales = balanceGroupScales(p, g);
        const tray = group.tray;
        ok(tray.length === spec.tray && new Set(tray).size === tray.length && tray.every((v) => v >= 1 && v <= 9) && group.limit === tray.length + BALANCE_SHARED_SPARE_HANGS && (group.spare === true) === (spec.spare === true), `${at} group ${g + 1}: tray and limit`);
        ok(scales.every((s) => scalePegs(s) === spec.pegs && new Set(s.fixed.map((f) => f.peg)).size === s.fixed.length && s.fixed.length >= spec.fixed[0] && s.fixed.length <= spec.fixed[1]), `${at} group ${g + 1}: notches and grey weights`);
        const sets = scales.map((s) => balanceSets(s, tray));
        if ((spec.pegs < 10 && n < 8) || (spec.tray === 7 && n < 1)) scales.forEach((s, i) => eq(sets[i], setsByHand(s, tray), `${at} group ${g + 1} scale ${i + 1}: every set that levels it, by trying them all`));
        const ways = balanceSharings(sets, tray.length, group.spare === true);
        const mine = scales.map((_, i) => p.solutions![g]!.reduce((m, code, w) => (code >= 0 && Math.floor(code / 16) === i ? m | (1 << w) : m), 0));
        eq(ways, [mine], `${at} group ${g + 1}: one sharing levels every scale`);
        const others = sets.reduce((k, list, i) => k + list.filter((m) => m !== mine[i]).length, 0);
        wrongSplits = Math.min(wrongSplits, others);
        ok(sets.every((list) => list.length >= 2) && others >= 2, `${at} group ${g + 1}: ${others} other sets level a scale on their own`);
        const d = balanceDeadEnds(scales, tray, sets, group.spare === true, 999);
        dead.push(d ?? -1);
        ok(d !== null && d >= spec.deadEnds[0] && d <= spec.deadEnds[1], `${at} group ${g + 1}: ${d} dead ends`);
        if (group.spare) {
          // Leaving a different weight out never balances: every way that levels all three leaves the same one.
          const spare = p.solutions![g]!.indexOf(-1);
          ok(ways.every((w) => w.every((m) => !(m & (1 << spare)))) && p.solutions![g]!.filter((c) => c < 0).length === 1, `${at}: only the ${tray[spare]} can stay on the tray`);
        }
      });
      const events = balanceSharedSolution(p);
      const par = balanceSharedPar(p);
      const done = replayBalanceShared(p, events.join(","));
      ok(done.secured === p.groups.length && done.hangs.reduce((a, b) => a + b, 0) === par && events.length === par, `${at}: the sharing hangs in par (${par})`);
      ok((spec.fullByS * 1000) / par >= 5000, `${at}: ${Math.round((spec.fullByS * 1000) / par)} ms a weight is a human pace`);
      const best = gradePlay(q, paced(events, spec.fullByS * 1000));
      if (best.score === 200) reach++;
      if (n >= 8) continue;
      if (level === "normal") ok(evaluateChallenge(heavyweight, { score: best.score, isCorrect: true, reactionAvgMs: null, extra: best.extra } as never).met, `${at}: full speed meets Heavyweight`);
      if (level === "normal") ok(!evaluateChallenge(heavyweight, { ...gradePlay(q, paced(events, spec.fullByS * 1000 + 2000)), isCorrect: true, reactionAvgMs: null } as never).met, `${at}: two seconds later doesn't`);
      // A weight that changes scales, or goes back to the tray and up again, costs one hang; a move along the scale nothing.
      const [w, s, peg] = events[0]!.split(":").map(Number) as [number, number, number];
      const scales = balanceGroupScales(p, 0);
      const spots = replayBalanceShared(p, events.join(",")).spots[0]!;
      const freeOn = (i: number) => Array.from({ length: spec.pegs }, (_, x) => x).filter((x) => !scales[i]!.fixed.some((f) => f.peg === x) && !spots.some((o) => o?.scale === i && o.peg === x));
      const along = freeOn(s)[0];
      const over = freeOn((s + 1) % scales.length)[0];
      if (along !== undefined) eq(replayBalanceShared(p, [events[0], `${w}:${s}:${along}`, `${w}:${s}:${peg}`].join(",")).hangs[0], 1, `${at}: moving along a scale is free`);
      if (over !== undefined) eq(replayBalanceShared(p, [events[0], `${w}:${(s + 1) % scales.length}:${over}`].join(",")).hangs[0], 2, `${at}: another scale costs a hang`);
      eq(replayBalanceShared(p, [events[0], String(w), events[0]].join(",")).hangs[0], 2, `${at}: hanging it again costs a hang`);
      const wasted = [events[0]!, String(w)];
      const spare = gradePlay(q, paced([...wasted, ...events], spec.fullByS * 1000));
      ok(partsAdd(spare) && spare.score === Math.round(200 - 20 / par), `${at}: one hang over par (${spare.score})`);
      // At the cap: no more hangs, but a hung weight still slides along its scale.
      const group = p.groups[0]!;
      const cap = [...Array.from({ length: group.limit }, (_, k) => (k % 2 ? [String(w), events[0]!] : k ? [String(w), events[0]!] : [events[0]!])).flat()];
      const atCap = replayBalanceShared(p, cap.join(","));
      eq(atCap.hangs[0], group.limit, `${at}: the cap`);
      const other = events.find((e) => !e.startsWith(`${w}:`))!;
      eq(replayBalanceShared(p, [...cap, other].join(",")).spots[0]!.filter(Boolean).length, 1, `${at}: nothing more hangs at the cap`);
      if (along !== undefined) eq(replayBalanceShared(p, [...cap, `${w}:${s}:${along}`].join(",")).spots[0]![w]!.peg, along, `${at}: it still slides at the cap`);
      // Expert: with par hung, the last weight stays on the tray.
      if (group.spare) {
        const last = p.solutions![0]!.indexOf(-1);
        const messy = events.map((e, i) => (i === 0 && along !== undefined ? `${w}:${s}:${along}` : e));
        const hole = freeOn(0).find((x) => x !== along);
        if (along !== undefined && hole !== undefined) eq(replayBalanceShared(p, [...messy, `${last}:0:${hole}`].join(",")).spots[0]!.filter(Boolean).length, balanceGroupPar(group), `${at}: the last weight can't be hung`);
      }
      // Unfinished: 120 times the share level, up to 10 more for early ones still standing; knocked off level pays nothing.
      const total = p.scales.length;
      const firstScale = events.filter((e) => e.split(":")[1] === "0").slice(0, balanceGroupPar(group)).filter((e, i, list) => list.indexOf(e) === i);
      const own = firstScale.filter((e) => p.solutions![0]![Number(e.split(":")[0])] === Number(e.split(":")[1]) * 16 + Number(e.split(":")[2]));
      const share = Math.round(120 / total);
      const early = gradePlay(q, [{ answer: own.join(","), atMs: 0 }], false).score;
      const late = gradePlay(q, [{ answer: own.join(","), atMs: spec.clockS * 1000 }], false).score;
      ok(late >= share - 1 && late <= share + 1 && early >= late && early <= Math.ceil(130 / total) + 1, `${at}: one scale level pays ${late} to ${early}`);
      eq(gradePlay(q, [{ answer: own.join(","), atMs: 1000 }, { answer: [...own, own[0]!.split(":")[0]!].join(","), atMs: 2000 }], false).score, 0, `${at}: a scale knocked off level pays nothing`);
      eq(gradePlay(q, [{ answer: "", atMs: 0 }], false).score, 0, `${at}: an untouched round`);
      ok(gradePlay(q, paced(events.slice(0, -1), 1000), false).score <= 130, `${at}: unfinished stays under its cap`);
    }
    ok(reach === seeds, `Counterweight ${level}: 200 on every deal (${reach} of ${seeds})`);
    dead.sort((a, b) => a - b);
    console.log(`  balance ${level}: 200 on ${reach}/${seeds}, dead ends ${dead[0]}/${dead[dead.length >> 1]}/${dead[dead.length - 1]}, at least ${wrongSplits} other sets level a scale`);
  }
  // Any arrangement that balances counts, not only the stored one.
  const p = deal<BalanceSharedPuzzle>("balance", "easy", 1);
  const scales = balanceGroupScales(p, 0);
  const tray = p.groups[0]!.tray;
  const sets = balanceSharings(scales.map((s) => balanceSets(s, tray)), tray.length, false)[0]!;
  const again = sets.flatMap((m, i) => [...balanceHangSet({ ...scales[i]!, fixed: [...scales[i]!.fixed] }, tray, m)!].map(([w, peg]) => `${w}:${i}:${peg}`));
  ok(replayBalanceShared(p, again.reverse().join(",")).secured === 1, "Counterweight: any order and arrangement that levels the group counts");
}
