/**
 * Don't Break the Chain's agreed gameplay changes (22 Dec 2026, chainDepthRev 5; docs/gameplay/games/chain.md).
 *
 *  1. chainDepthRev 4 (the era pinned) deals and grades exactly as main did (fixtures/chain-rev4-legacy.json).
 *  2. Every level's deal, tapped evenly to end on its full-speed time, is 200 through gradeAnswer; later or broken is not.
 *  3. Breaks: a wrong charm or an expired window goes back to the board's first link once, on every link of every board
 *     (reversed ones too); finished boards stay; 5 accuracy points each, down to 0; one failed tap is one break.
 *  4. Repeated links earn nothing twice; retry-heavy runs past the older 61-tap limit still grade.
 *  5. The longest chain runs across boards; wrong charms and expired windows are counted apart.
 *  6. The phone's live replay (to its clock) agrees with the server's.
 *
 *   bun scripts/chain-agreed-check.ts
 */
import { setDealPin } from "../src/lib/duel/dealEra";
import { createHash } from "node:crypto";
import legacy from "./fixtures/chain-rev4-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { CHAIN_SNAP_MS, chainBlockOf, chainBoardIndex, chainRequiredAt, chainReversedAt, chainRules, chainTimeLimitMs, chainWindowMs, encodeChainAnswer, replayChain, type ChainTap } from "../src/lib/duel/chain";
import type { ChainPuzzleData } from "../src/lib/duel/types";

// The level pace (2 Jan 2027) has its own check (level-pace-check); this one keeps reading the deals it was written for.
setDealPin("preLevelPace", true);

type Lv = "easy" | "normal" | "hard" | "expert";
let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const deal = (seed: number, level: Lv) => withSeededRandom(seed, () => generatePuzzle("chain", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as ChainPuzzleData;
/** The charm link `k` needs that this board run hasn't used (each required charm is on its board once). */
const rightNode = (p: ChainPuzzleData, k: number) => {
  const need = chainRequiredAt(p, k)!;
  return p.boards[chainBoardIndex(k, p)]!.findIndex((n) => n.shape === need.shape && n.colour === need.colour);
};

/* 1. */
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [Lv, number, string, string][]) {
  const p = deal(seed, level) as any;
  ok(digest(p) === dealt, `${level} ${seed}: chainDepthRev 4 deals as before`);
  const total = chainRules(p).length;
  const grades = Array.from({ length: 8 }, (_, run) => {
    const taps: string[] = [];
    let t = 500;
    let used: number[] = [];
    let b0 = 0;
    const stop = run === 7 ? total : 3 + run * 9;
    for (let k = 0; k < total; k++) {
      const b = chainBoardIndex(k, p);
      if (b !== b0) { used = []; b0 = b; }
      const need = chainRequiredAt(p, k)!;
      const node = p.boards[b].findIndex((n: any, i: number) => n.shape === need.shape && n.colour === need.colour && !used.includes(i));
      used.push(node);
      if (run < 7 && k === stop) taps.push(run % 2 ? `${(node + 1) % 20}@${t}` : `${node}@${t + 9000}`);
      taps.push(`${node}@${t}`);
      t += 500 + run * 40;
    }
    return gradeAnswer(p, `${taps.join(",")}|${["complete", "momentum", "wrong", "timer"][run % 4]}`, Math.max(0, chainTimeLimitMs(p) - t), undefined, 0);
  });
  ok(digest(grades) === graded, `${level} ${seed}: chainDepthRev 4 grades as before`);
}
pinSpeedPreAgreed(false);

const LINKS: Record<Lv, number> = { easy: 24, normal: 40, hard: 48, expert: 56 };
const CHARMS: Record<Lv, number> = { easy: 4, normal: 5, hard: 6, expert: 7 };
const CLOCK_S: Record<Lv, number> = { easy: 60, normal: 45, hard: 60, expert: 70 };
const REVERSED: Record<Lv, number[]> = { easy: [], normal: [5], hard: [4, 7], expert: [3, 5, 7] };
const FULL_S: Record<Lv, number> = { easy: 30, normal: 33, hard: 40, expert: 50 };

const claim = (p: ChainPuzzleData, taps: ChainTap[]) => Math.max(0, chainTimeLimitMs(p) - (taps.at(-1)?.t ?? 0));
const grade = (p: ChainPuzzleData, taps: ChainTap[], reason: "timer" | "complete" = "complete") => gradeAnswer(p as never, encodeChainAnswer({ taps, reason }), claim(p, taps), undefined, 0);
const extra = (g: ReturnType<typeof grade>) => g.extra as Record<string, number>;

/** Plays the chain at `gap`, breaking once at each link of `breaks` ("wrong" or "slow"), then on. */
function play(p: ChainPuzzleData, gap: number, breaks: { at: number; kind: "wrong" | "slow" }[] = [], stopAt = Infinity): ChainTap[] {
  const taps: ChainTap[] = [];
  const total = chainRules(p).length;
  const block = chainBlockOf(p);
  const left = [...breaks];
  let k = 0;
  let t = gap;
  while (k < Math.min(total, stopAt)) {
    const b = left[0];
    if (b && b.at === k) {
      left.shift();
      const first = k % block === 0 && (k === 0 || taps.at(-1)?.node === -1);
      if (b.kind === "wrong") {
        const node = (rightNode(p, k) + 1) % p.boards[0]!.length;
        const bad = p.boards[chainBoardIndex(k, p)]!.findIndex((_, i) => i !== rightNode(p, k) && !Array.from({ length: k % block }, (_, j) => rightNode(p, k - 1 - j)).includes(i));
        taps.push({ node: bad < 0 ? node : bad, t });
        t += CHAIN_SNAP_MS + gap;
      } else if (!first) {
        // The window runs out on its own; play picks up after the snap.
        t = (taps.at(-1)?.t ?? 0) + chainWindowMs(k + 1, p) + CHAIN_SNAP_MS + gap;
      }
      k = Math.floor(k / block) * block;
      continue;
    }
    taps.push({ node: rightNode(p, k), t });
    k++;
    t += gap;
  }
  return taps;
}

const SEEDS = process.env["CHECKS_FULL"] === "1" ? 400 : 60;
for (const level of ["easy", "normal", "hard", "expert"] as Lv[]) {
  let full = 0;
  for (let s = 0; s < SEEDS; s++) {
    const seed = 47_000 + s * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    const total = chainRules(p).length;
    const block = chainBlockOf(p);
    ok(p.chainDepthRev === 5 && total === LINKS[level] && block === CHARMS[level] && p.boards.length === total / block && p.cycles!.every((c) => c.length === CHARMS[level]) && chainTimeLimitMs(p) === CLOCK_S[level] * 1000, `${name}: the level's links, charms, boards and clock`);
    ok(p.boards.every((_, b) => Array.from({ length: block }, (_, i) => chainReversedAt(p, b * block + i)).every((r) => r === REVERSED[level].includes(b + 1))), `${name}: the reversed boards are ${REVERSED[level].join() || "none"}`);
    ok(p.boards.every((board, b) => p.cycles![b]!.every((c) => board.filter((n) => n.shape === c.shape && n.colour === c.colour).length === 1)), `${name}: each needed charm is on its board once`);

    // 200, evenly, at a human pace.
    const gap = Math.floor((FULL_S[level] * 1000) / total);
    const clean = play(p, gap);
    const best = grade(p, clean);
    if (best.score === 200 && best.isCorrect) full++;
    else ok(false, `${name}: an even run scores ${best.score}`);
    ok(extra(best)["bestRun"] === total && extra(best)["wrongCharms"] === 0 && extra(best)["lapses"] === 0, `${name}: an unbroken chain of ${total}`);
    const late = clean.map((tap, i) => (i === clean.length - 1 ? { ...tap, t: FULL_S[level] * 1000 + 300 } : tap));
    ok(grade(p, late).score < 200, `${name}: a finish 0.3 s after full speed is not 200`);
    ok(grade(p, [], "timer").score === 0, `${name}: no taps score 0`);

    // Every link of every board, both kinds of break.
    for (let k = 0; k < total; k++) {
      const back = Math.floor(k / block) * block;
      for (const kind of ["wrong", "slow"] as const) {
        if (kind === "slow" && k === 0) continue;
        const taps = play(p, 300, [{ at: k, kind }]);
        const r = replayChain(p, { taps, reason: "complete" }).recover!;
        ok(r.snaps.length === 1 && r.snaps[0]!.link === k && r.snaps[0]!.backTo === back && r.snaps[0]!.kind === (kind === "wrong" ? "wrong" : "momentum"), `${name}: a ${kind} break at link ${k + 1} goes back to ${back} once`);
        ok(r.best === Math.max(k, total - back), `${name}: best chain ${r.best} after a break at ${k + 1}`);
        if (s < 6) {
          const g = grade(p, taps);
          ok(g.isCorrect && g.score === 195 && g.errors === 1, `${name}: one ${kind} break at link ${k + 1} is 195 (${g.score})`);
        }
      }
    }

    // One failed tap, one break: a late tap (right or wrong), and quick taps while it snaps.
    const some = play(p, 300, [], block + 2);
    const at = some.at(-1)!.t + chainWindowMs(block + 3, p);
    const lateTap = (d: number, node: number) => replayChain(p, { taps: [...some, { node, t: at + d }], reason: "timer" }, at + d).recover!;
    ok(lateTap(0, rightNode(p, block + 2)).snaps.length === 0, `${name}: a tap on the window's last ms counts`);
    ok([1, 50, CHAIN_SNAP_MS - 1].every((d) => [rightNode(p, block + 2), 0, 7].every((n) => lateTap(d, n).snaps.length === 1 && lateTap(d, n).wrong === 0)), `${name}: a tap just too late is one break, not two`);
    const badNode = p.boards[0]!.findIndex((_, i) => !Array.from({ length: block }, (_, j) => rightNode(p, j)).includes(i));
    ok(replayChain(p, { taps: [0, 40, 80, 300].map((d) => ({ node: badNode, t: 500 + d })), reason: "timer" }, 900).recover!.snaps.length === 1, `${name}: four quick wrong taps are one break`);
    const dup = [...clean.slice(0, 2), { node: clean[0]!.node, t: clean[1]!.t + 20 }, ...clean.slice(2)];
    ok(grade(p, dup).score === 200, `${name}: a linked charm tapped again does nothing`);

    // Points for breaks.
    if (s < 10) {
      for (const n of [1, 2, 3, 4, 5, 9]) {
        const g = grade(p, play(p, 250, Array.from({ length: n }, (_, i) => ({ at: 1, kind: i % 2 ? "slow" : "wrong" }) as const)));
        const tEnd = play(p, 250, Array.from({ length: n }, (_, i) => ({ at: 1, kind: i % 2 ? "slow" : "wrong" }) as const)).at(-1)!.t;
        if (tEnd <= FULL_S[level] * 1000) ok(g.score === 180 + Math.max(0, 20 - 5 * n), `${name}: ${n} breaks score ${g.score}`);
        ok(extra(g)["wrongCharms"] === Math.ceil(n / 2) && extra(g)["lapses"] === Math.floor(n / 2), `${name}: ${n} breaks counted by kind`);
      }
    }

    // Grinding the first board never adds credit, and a run past the older 61 taps still grades.
    const grind: ChainTap[] = [];
    let t = 200;
    while (t < chainTimeLimitMs(p) - 4000) {
      for (let k = 0; k < block - 1; k++) { grind.push({ node: rightNode(p, k), t }); t += 90; }
      grind.push({ node: badNode, t });
      t += CHAIN_SNAP_MS + 20;
    }
    ok(grind.length > 61 && grade(p, grind, "timer").score === 0, `${name}: ${grind.length} taps on one board earn nothing`);
    const heavy = play(p, 130, Array.from({ length: 14 }, () => ({ at: block - 1, kind: "wrong" as const })));
    ok(heavy.length > 61 && grade(p, heavy).isCorrect && extra(grade(p, heavy))["links"] === total, `${name}: a chain finished after 14 breaks (${heavy.length} taps) is a finish`);

    // Unfinished: the links standing at the end. Expiry inside a window keeps them; a window that ran out does not.
    const part = play(p, 300, [], block * 2 + 1);
    const shift = chainTimeLimitMs(p) - part.at(-1)!.t - 200;
    const atEnd = part.map((tap) => ({ ...tap, t: tap.t + shift }));
    ok(grade(p, atEnd, "timer").score === Math.round((130 * (block * 2 + 1)) / total), `${name}: links standing at the end are the credit`);
    ok(grade(p, part, "timer").score === Math.round((130 * block * 2) / total) && grade(p, part, "timer").errors === 1, `${name}: stopping lets the window run out: back to the board's start`);
    const restart = [...atEnd.slice(0, -1), { node: 19, t: atEnd.at(-1)!.t }];
    const rr = replayChain(p, { taps: restart, reason: "timer" });
    ok(rr.links === block * 2 || rr.links === block * 2 + 1, `${name}: the clock running out during a restart keeps the finished boards`);

    // The phone's picture at every tap, and between them, is the server's on the same log.
    const mixed = play(p, 280, [{ at: block + 1, kind: "wrong" }, { at: 2 * block, kind: "slow" }, { at: 3 * block - 1, kind: "slow" }]);
    const end = replayChain(p, { taps: mixed, reason: "complete" });
    ok(mixed.every((tap, i) => {
      const live = replayChain(p, { taps: mixed.slice(0, i + 1), reason: "timer" }, tap.t);
      return end.recover!.snaps.filter((x) => x.at <= tap.t).length === live.recover!.snaps.length && live.recover!.outcomes.join() === end.recover!.outcomes.slice(0, i + 1).join();
    }), `${name}: the phone's live chain matches the server's`);
  }
  ok(full === SEEDS, `${level}: every deal reaches 200`);
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200 (${LINKS[level]} links in ${FULL_S[level]} s, ${(FULL_S[level] / LINKS[level]).toFixed(2)} s a tap)`);
}

const help = JSON.stringify(PUZZLE_INSTRUCTIONS.chain);
ok(/restarts this board/.test(help) && !/ends the chain|forgiven|milestone|overcharge/i.test(help), "the help says a break restarts the board");
console.log(`${failed ? "FAIL" : "PASS"}: chain-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
