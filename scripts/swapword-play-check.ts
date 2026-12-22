/**
 * swapword-play-check: Swapword swapwordRev 9 (docs/gameplay/games/swapword.md, src/lib/duel/wordPlay/swapword.ts).
 *
 *  1. Every board of every level holds its rules (scripts/swapword-play-bank.ts boardFault): scrambled in loops of three
 *     and four, crossings among the wrong tiles, par proved with equal letters interchangeable, one arrangement of everyday
 *     words, worked out from the marks alone.
 *  2. The shortest repair of every board grades 200 at a skilled pace.
 *  3. The rules: equal letters refused free, a swap back counts, gold tiles move, the last swap is scored before the limit.
 *  4. The score: swaps from par evenly to 0 at the limit, speed evenly to 0, unfinished by tiles put home less those moved
 *     out; the deal and what the phone is told.
 */
import { mergePuzzle, splitPuzzle } from "../src/lib/duel/secrets";
import { encodeSwapword, type SwSwap } from "../src/lib/duel/swapword";
import { checkSwapwordMoves } from "../src/lib/duel/swapword.server";
import type { SwapwordPuzzleData } from "../src/lib/duel/types";
import { replaySwaps, SWAPWORD_PLAY } from "../src/lib/duel/wordPlay/swapword";
import { swapwordPuzzle } from "../src/lib/duel/wordPlay/swapword.server";
import { SWAPWORD_PLAY_BANK } from "../src/lib/duel/wordPlay/swapwordBank.server";
import { boardFault } from "./swapword-play-bank";
import { checker, gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

const { ok, done } = checker("swapword-play-check");
/** A skilled pace: reading each word, then each swap. */
const PACE = { wordMs: 3_000, swapMs: 2_000 };

for (const level of PLAY_LEVELS) {
  const s = SWAPWORD_PLAY[level];
  const bank = SWAPWORD_PLAY_BANK[level];
  ok(bank.length >= 200 && new Set(bank.map((e) => e[0])).size === bank.length, `${level}: ${bank.length} different boards`);
  const pars = new Set<number>();
  bank.forEach((e, i) => {
    const tag = `${level} board ${i} (${e[0]})`;
    const fault = boardFault(level, e);
    ok(fault === null, `${tag}: ${fault}`);
    const p = swapwordPuzzle(level, e);
    pars.add(p.minSwaps);
    ok(p.maxSwaps === p.minSwaps + s.spare, `${tag}: ${s.spare} spare swaps`);
    const ms = PACE.wordMs * (level === "hard" ? 8 : 6) + PACE.swapMs * p.minSwaps;
    const g = gradeAt(p, p.repair!, ms, s.timeLimitMs);
    ok(g.isCorrect && g.score === 200, `${tag}: the shortest repair in ${ms / 1000} s grades ${g.score}`);
  });
  console.log(`${level}: par ${Math.min(...pars)} to ${Math.max(...pars)}`);

  /* 3 and 4, on the level's first board. */
  const p = swapwordPuzzle(level, bank[0]!);
  const L = s.timeLimitMs;
  const at = (answer: string, ms = 0) => gradeAt(p, answer, ms, L);
  const repair = p.repair!.split(",").map((x) => x.split("-").map(Number) as SwSwap);
  const letters = [...p.start];
  const twins = letters.flatMap((ch, i) => letters.flatMap((c, j) => (j > i && c === ch ? [[i, j] as SwSwap] : [])));
  ok(twins.length > 0 && replaySwaps(p.start, twins.slice(0, 5), p.maxSwaps).swaps === 0 && at(encodeSwapword([...twins.slice(0, 5), ...repair])).score === 200, `${level}: equal letters are refused and cost nothing`);
  const waste = (n: number): SwSwap[] => Array.from({ length: n }, () => repair[0]!);
  for (let extra = 2; extra <= s.spare; extra += 2)
    ok(at(encodeSwapword([...waste(extra), ...repair])).score === Math.round(200 - (20 * extra) / s.spare), `${level}: a swap made and unmade ${extra / 2} times costs ${extra} swaps`);
  const last = at(encodeSwapword([...waste(s.spare), ...repair]));
  ok(last.isCorrect && last.score === 180, `${level}: the last allowed swap mends the board before the limit is tested`);
  const out = at(encodeSwapword([...waste(s.spare + 2), ...repair]));
  ok(!out.isCorrect && out.extra["swaps"] === p.maxSwaps, `${level}: nothing counts after the limit`);
  ok(at(p.repair!, L).score === 170 && at(p.repair!, (s.fullByMs + L) / 2).score === 185, `${level}: speed falls evenly to 0`);
  const sol = p.solution!;
  const home = (b: string) => [...sol].filter((ch, t) => b[t] === ch).length;
  const wrong = sol.length - home(p.start);
  for (let k = 0; k < repair.length; k++) {
    const list = repair.slice(0, k);
    const b = replaySwaps(p.start, list, p.maxSwaps).board;
    ok(at(encodeSwapword(list)).score === Math.round((130 * (home(b) - home(p.start))) / wrong), `${level}: ${k} swaps of the repair`);
  }
  const golds = letters.flatMap((ch, t) => (ch === sol[t] ? [t] : []));
  const [g1, g2] = golds.flatMap((a) => golds.filter((b) => letters[a] !== letters[b]).map((b) => [a, b] as const))[0]!;
  const moved = encodeSwapword([[g1, g2]]);
  ok(replaySwaps(p.start, [[g1, g2]], p.maxSwaps).swaps === 1 && at(moved).score === 0 && at("").score === 0, `${level}: gold tiles can be moved; moving them out earns nothing, never less`);
  const one = repair.findIndex((_, k) => home(replaySwaps(p.start, repair.slice(0, k + 1), p.maxSwaps).board) - home(p.start) >= 3);
  const net = encodeSwapword(repair.slice(0, one + 1));
  const after = replaySwaps(p.start, repair.slice(0, one + 1), p.maxSwaps).board;
  if (after[g1] === sol[g1] && after[g2] === sol[g2]) ok(at(`${net},${moved}`).score === Math.round((130 * (home(after) - home(p.start) - 2)) / wrong), `${level}: two tiles moved out come off the ones put home`);

  for (const seed of [1, 22, 333, 4444]) {
    const d = playDeal("swapword", level, seed);
    ok(d.swapwordRev === 9 && JSON.stringify(d) === JSON.stringify(playDeal("swapword", level, seed)), `${level} seed ${seed}: swapwordRev 9, the same for everyone`);
    const { pub, priv } = splitPuzzle(d);
    const open = pub as SwapwordPuzzleData;
    ok(!open.solution && !open.repair && open.minSwaps === d.minSwaps && Bun.deepEquals(mergePuzzle(pub, priv as Record<string, unknown>), d), `${level} seed ${seed}: the solution and the repair stay on the server, par is shown`);
    const view = checkSwapwordMoves(d, d.repair!);
    ok(view.solved && view.marks.every((m) => m === 2) && !JSON.stringify(checkSwapwordMoves(d, "")).includes(d.solution!), `${level} seed ${seed}: the live reply is marks only`);
  }
}
/* The page's own example: B, C, A needing A, B, C takes two swaps. */
ok(replaySwaps("BCA", [[0, 2], [1, 2]], 5, "ABC").solved && !replaySwaps("BCA", [[0, 2]], 5, "ABC").solved, "B, C, A needs two swaps");
done();
