/**
 * Gemstone matchupRev 16 (planned refills, Stage 1; docs/gameplay/games/matchup.md, docs/arcade-standard/matchup.md):
 *  1. The deal: every level deals matchupRev 16 on a seed of its proved bank; matchupPreRefill deals matchupRev 15 still.
 *  2. The proof: stored witnesses replay through the server to exactly 200, every part full, each swap at least 30 ticks
 *     after the board settles (HUMAN_LIMITS allow 24). A sample of each level; every one with --full.
 *  3. The board: 7 × 8, the agreed colours, previews, ice and hint; the preview is the queue that falls in.
 *  4. The rules: specials only from the swap's own shape; stones stop, and break beside a line; two-hit ice; chests swap
 *     only into a gem's line; a refill counts once and only in a line of its own.
 *  5. Scoring: four parts to exactly 200, rounded once; nothing scores for ice, big lines or cascades; an untouched run
 *     is 0 and a played one at least 1; all four targets end the run; the last swap keeps its cascade.
 *  6. matchupRev 15 and earlier carry none of the new state. The help, results and practice stamps read matchupRev 16.
 *
 *   bun scripts/gemstone-queue-check.ts [--full]
 */
import { decodeInputEvents } from "../src/lib/arcade/engine";
import * as M from "../src/lib/arcade/matchup";
import { stdRoundOnce } from "../src/lib/arcade/arcadeStandard";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { MATCHUP_DEAL_V16 } from "../src/lib/duel/matchupDealV16.server";
import { GEM_BANK } from "./gemstone-queue-deal";
import { BANK_LEVELS, checkBank } from "./strategy-deal-lib";
import { FULL_DEPTH } from "./check-depth";

type S = M.MatchupState;
let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const { MATCHUP_SIZE: W, MATCHUP_STONE: STONE, MATCHUP_TREASURE: CHEST, MATCHUP_V16_LEVELS: LV, MATCHUP_INPUT_SWAP: SWAP } = M;
const swap = (t: number, a: number, b: number) => ({ t, k: SWAP, a: Math.trunc(a / W), b: a % W, c: Math.trunc(b / W), d: b % W });

console.log("1. The deal");
for (const level of BANK_LEVELS) {
  const opts = level === "normal" ? undefined : { level };
  const bank = new Set(MATCHUP_DEAL_V16[level]);
  ok(bank.size === GEM_BANK.want, `${level}: ${GEM_BANK.want} different proved seeds (${bank.size})`);
  for (let n = 0; n < 8; n++) {
    // Changed 2 Jan 2027: rooms deal matchupRev 17 (gemstone17-check), so arcadePreDifficulty pins the deal this check proves.
    const deal = () => withDealOptions({ pins: ["arcadePreDifficulty"] }, () => generatePuzzle("matchup", opts as never)) as unknown as { seed: number; matchupRev: number; level?: string };
    const now = withSeededRandom(1600 + n, deal);
    const again = withSeededRandom(1600 + n, deal);
    const old = withSeededRandom(1600 + n, () => withDealOptions({ pins: ["matchupPreRefill"] }, () => generatePuzzle("matchup", opts as never) as unknown as { seed: number; matchupRev: number; level?: string }));
    ok(now.matchupRev === 16 && bank.has(now.seed), `${level} ${n}: rooms deal matchupRev 16 on a proved seed`);
    ok(now.seed === again.seed, `${level} ${n}: the room seed alone decides the deal`);
    ok(old.matchupRev === 15, `${level} ${n}: matchupPreRefill deals matchupRev 15`);
  }
}

console.log("2. The proof");
{
  const r = checkBank(GEM_BANK, FULL_DEPTH ? 1 : 12);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  console.log(`  ${r.replayed} of ${r.stored} stored runs replayed to exactly 200`);
}

console.log("3. The board");
const AGREED = { easy: [5, 3, 5, 3], normal: [6, 3, 10, 5], hard: [7, 2, 18, 0], expert: [8, 2, 18, 0] } as const;
for (const level of BANK_LEVELS) {
  const lv = LV[level];
  const game = M.matchupGameFor(16, level);
  ok([lv.colours, lv.preview, lv.ice, lv.hintS].join() === AGREED[level].join(), `${level}: the agreed colours, preview, ice and hint`);
  ok(game.runTicks === 5400, `${level}: 90 s`);
  const need = new Set<string>();
  for (const seed of MATCHUP_DEAL_V16[level].slice(0, 40)) {
    const s = game.init(seed) as S;
    ok(s.cells.length === 7 * 8 && M.matchupRowsFor(16) === 8, `${level} ${seed}: a 7 × 8 board`);
    ok(!M.matchupHasLine(s.cells) && !!M.matchupFindSwapV16(s.cells, s.ice!), `${level} ${seed}: opens with a swap and no line`);
    ok(s.cells.filter((k) => k === CHEST).length === 1, `${level} ${seed}: one chest at a time`);
    ok(s.cells.filter((k) => k === STONE).length === lv.stones, `${level} ${seed}: ${lv.stones} stones`);
    ok(s.ice!.filter((v) => v === 2).length === lv.ice && s.ice!.every((v) => v === 0 || v === 2), `${level} ${seed}: ${lv.ice} cells of whole ice`);
    ok(new Set(s.cells.filter((k) => k < STONE && k !== CHEST)).size === lv.colours, `${level} ${seed}: exactly ${lv.colours} colours`);
    ok(lv.stones > 0 || s.queues.every((q) => !q.includes(STONE)), `${level} ${seed}: stones only at Hard and Expert`);
    need.add(s.goalNeed!.join());
    // The preview is the queue's own next gems, whatever is played.
    const m = M.matchupFindSwapV16(s.cells, s.ice!)!;
    const after = game.step(s, { t: 1, k: SWAP, a: m.row1, b: m.col1, c: m.row2, d: m.col2 } as never) as S;
    const first = after.lastAnimation![0]!;
    for (const move of first.moves.filter((x) => x.fromRow < 0)) {
      const place = first.moves.filter((x) => x.fromRow < 0 && x.toCol === move.toCol && x.toRow > move.toRow).length;
      ok(first.after[move.toRow * W + move.toCol] === s.queues[move.toCol]![s.heads[move.toCol]! + place], `${level} ${seed}: column ${move.toCol}'s preview falls in, lowest first`);
    }
  }
  ok(need.size > 5, `${level}: the goals' order changes with the seed (${need.size})`);
}

console.log("4. The rules");
/** A board with no line and no swap by itself: a two-colour-pair weave; tests write their own cells over it. */
function blank(level: M.MatchupLevelName, queue: number[]): S {
  const s = structuredClone(M.matchupGameFor(16, level).init(MATCHUP_DEAL_V16[level][0]!)) as S;
  s.cells = s.cells.map((_, i) => [4, 5][(i % W) % 2]! + 0);
  s.cells = s.cells.map((_, i) => ((Math.trunc(i / W) >> 1) + (i % W)) % 2 ? 4 : 3);
  s.ice = s.cells.map(() => 0);
  s.treasurePlaced = 6;
  s.queues = s.queues.map(() => queue.concat(new Array(400).fill(0).map((_, i) => [3, 4][(i >> 1) % 2]!)));
  s.heads = s.heads.map(() => 0);
  return s;
}
const G = M.matchupGameFor(16, "normal");
const at = (r: number, c: number) => r * W + c;
{
  // A swapped line of four makes one Bomb where the swap landed.
  const s = blank("normal", []);
  for (const c of [0, 1, 3]) s.cells[at(7, c)] = 1;
  s.cells[at(6, 2)] = 1;
  const n = G.step(s, swap(1, at(6, 2), at(7, 2)) as never) as S;
  ok(n.lastAnimation![0]!.created.length === 1 && n.lastAnimation![0]!.created[0]!.index === at(7, 2), "a swapped line of four makes one special, where the swap landed");
}
{
  // A falling line of four makes nothing: over many real runs no later cascade step ever creates a special.
  let later = 0;
  let laterFour = 0;
  let first = 0;
  let credited = 0;
  let stones = 0;
  let refused = 0;
  for (const level of BANK_LEVELS)
    for (const seed of MATCHUP_DEAL_V16[level].slice(0, 10)) {
      const game = M.matchupGameFor(16, level);
      let s = game.init(seed) as S;
      let salt = seed;
      while (!game.isOver(s)) {
        let input = null;
        if (s.tick + 1 >= s.busyUntil! + 24) {
          // A swap chosen by a small stream among every open one.
          const open: [number, number][] = [];
          for (let i = 0; i < s.cells.length; i++) {
            if (i % W < W - 1 && M.matchupSwapOkV16(s.cells, s.ice!, i, i + 1)) open.push([i, i + 1]);
            if (i + W < s.cells.length && M.matchupSwapOkV16(s.cells, s.ice!, i, i + W)) open.push([i, i + W]);
          }
          salt = (Math.imul(salt, 1103515245) + 12345) >>> 0;
          const pick = open[(salt >>> 8) % open.length]!;
          input = swap(s.tick + 1, pick[0], pick[1]);
        }
        const p = s;
        s = game.step(s, input as never) as S;
        if (s.swaps === p.swaps) continue;
        s.lastAnimation!.forEach((step, k) => {
          const runs = M.matchupRuns(step.before);
          const inLine = new Set(runs.flatMap((r) => r.cells));
          if (k === 0) first += step.created.length;
          else {
            later += step.created.length;
            if (runs.some((r) => r.length >= 4)) laterFour++;
          }
          for (const c of step.refills ?? []) ok(k > 0 && inLine.has(c), "a credited refill stood in a natural line, after the first clear");
          for (const c of step.cleared)
            if (step.before[c] === STONE) {
              stones++;
              ok([c - W, c + W, c % W ? c - 1 : -1, (c + 1) % W ? c + 1 : -1].some((n) => inLine.has(n)), "a broken stone stood directly beside a line");
            }
        });
        ok(new Set(s.lastRefills).size === s.lastRefills!.length && s.lastRefills!.every((id) => id % 10 < LV[level].preview), "each preview gem is credited at most once");
        credited += s.lastRefills!.length;
        const cleared = s.lastAnimation!.flatMap((a) => a.cleared.map((c) => a.before[c]!)).filter((k) => k !== CHEST && k !== STONE).length;
        ok(s.gemsCleared! - p.gemsCleared! === cleared, "gems cleared counts gems alone, once each");
        ok(s.cells.filter((k) => k === CHEST).length <= 1, "never two chests");
      }
      const chest = s.cells.indexOf(CHEST);
      if (chest >= 0 && s.cells.includes(STONE)) refused += M.matchupSwapOkV16(s.cells, s.ice!, s.cells.indexOf(STONE), s.cells.indexOf(STONE) + (s.cells.indexOf(STONE) % W ? -1 : 1)) ? 1 : 0;
    }
  ok(later === 0 && laterFour > 0 && first > 0, `cascades made ${later} specials (${laterFour} falling lines of four or more seen), swaps made ${first}`);
  ok(credited > 0 && stones > 0 && refused === 0, `${credited} refills credited, ${stones} stones broken, no swap moved a stone`);
}
{
  // A chest moves only by a swap that makes a gem line; never by a special or for nothing.
  const s = blank("normal", []);
  s.cells[at(6, 2)] = CHEST;
  ok(!M.matchupSwapOkV16(s.cells, s.ice!, at(6, 2), at(7, 2)), "a chest does not swap for nothing");
  s.cells[at(7, 2)] = 1;
  s.cells[at(6, 0)] = 1;
  s.cells[at(6, 1)] = 1;
  ok(M.matchupSwapOkV16(s.cells, s.ice!, at(6, 2), at(7, 2)), "a chest swaps with a gem that then makes a line");
  const n = G.step(s, swap(1, at(6, 2), at(7, 2)) as never) as S;
  ok(n.treasures === 1, "a chest on the bottom row is collected");
  s.cells[at(7, 2)] = M.MATCHUP_STAR;
  ok(!M.matchupSwapOkV16(s.cells, s.ice!, at(6, 2), at(7, 2)), "a chest does not swap with a special");
}
{
  // Ice: the first clear cracks, the second breaks, and neither scores.
  const s = blank("normal", []);
  s.ice![at(7, 1)] = 2;
  s.cells[at(7, 0)] = 1;
  s.cells[at(7, 1)] = 1;
  s.cells[at(6, 2)] = 1;
  const n = G.step(s, swap(1, at(6, 2), at(7, 2)) as never) as S;
  ok(n.iceCracked === 1 && n.iceBroken === 0 && n.ice![at(7, 1)] === 1, "one clear cracks whole ice");
  ok(M.matchupStdParts(n).ice === 0 && M.matchupStdParts(n).big === 0, "ice and big lines score nothing");
}

console.log("5. Scoring");
for (const level of BANK_LEVELS) {
  const game = M.matchupGameFor(16, level);
  const full = LV[level].full;
  let idle = game.init(MATCHUP_DEAL_V16[level][1]!) as S;
  while (!game.isOver(idle)) idle = game.step(idle, null) as S;
  ok(game.score(idle) === 0 && idle.tick === 5400, `${level}: an untouched run lasts 90 s and scores 0`);
  const done = { ...idle, acted: 1, gemsCleared: full.gems, treasures: full.treasure, refills: full.refills, goalLeft: idle.goalNeed!.map((n, i) => (i < full.goals ? 0 : n)) } as unknown as S;
  ok(game.score(done) === 200, `${level}: every target met is 200 (${game.score(done)})`);
  const more = { ...done, gemsCleared: 9999, treasures: 6, refills: 999, goalLeft: idle.goalNeed!.map(() => 0) } as S;
  ok(game.score(more) === 200, `${level}: never over 200`);
  for (const key of ["gemsCleared", "treasures", "refills"] as const) ok(game.score({ ...done, [key]: 0 } as S) < 200, `${level}: ${key} short is short of 200`);
  // Rounded once: the total is the floor of the exact sum, and the shown parts add up to it.
  for (let k = 1; k < 200; k++) {
    const st = { ...done, gemsCleared: (k * 13) % (full.gems + 20), treasures: k % (full.treasure + 1), refills: (k * 7) % (full.refills + 3), goalLeft: idle.goalNeed!.map((n, i) => (i < k % (full.goals + 1) ? 0 : n)) } as S;
    const p = M.matchupStdParts(st);
    const exact = (40 * Math.min(1, st.gemsCleared! / full.gems) + 65 * Math.min(1, st.treasures! / full.treasure) + 30 * Math.min(1, st.refills! / full.refills) + 65 * Math.min(1, M.matchupGoalsMet(st) / full.goals));
    const sum = p.core + p.goals + p.treasure + p.refills!;
    ok(Math.abs(sum - Math.floor(exact + 1e-9)) < 1e-9 && game.score(st) === Math.max(1, sum), `${level}: ${sum} is ${exact.toFixed(3)} rounded once`);
    const lines = revealStdParts("matchup", st)!;
    ok(lines.reduce((n, l) => n + l.points, 0) === sum, `${level}: the results lines add up to the score`);
  }
}
ok(stdRoundOnce([{ max: 65, got: 1, of: 3 }, { max: 65, got: 1, of: 3 }, { max: 40, got: 1, of: 3 }, { max: 30, got: 1, of: 3 }]).total === 66, "a third of every part is 66, not four floors");
{
  // All four targets end the run early, once the cascade has settled: the proof's own runs stop before 90 s.
  const { readWitnesses, candidateSeed } = await import("./strategy-deal-lib");
  const { gemRunString } = await import("./gemstone-queue-deal");
  const { replayMatchupRun } = await import("../src/lib/duel/matchup");
  for (const level of BANK_LEVELS) {
    const w = readWitnesses(GEM_BANK.witness).witnesses.find((x) => x.level === level)!;
    const s = replayMatchupRun(candidateSeed(w.i), gemRunString(candidateSeed(w.i), level, decodeInputEvents(w.log)).raw, 16, level).state as S;
    ok(s.full === 1 && s.tick < 5400 && s.tick >= s.busyUntil!, `${level}: a 200 ends the run once its cascade settles (tick ${s.tick})`);
  }
  // A swap on the last tick is resolved whole.
  let s = G.init(MATCHUP_DEAL_V16.normal[2]!) as S;
  while (s.tick < 5399) s = G.step(s, null) as S;
  const m = M.matchupFindSwapV16(s.cells, s.ice!)!;
  s = G.step(s, { t: 5400, k: SWAP, a: m.row1, b: m.col1, c: m.row2, d: m.col2 } as never) as S;
  ok(G.isOver(s) && s.gemsCleared! >= 3 && G.score(s) >= 1, "a swap on the last tick keeps its whole cascade");
}

console.log("6. Older stamps, the help and the stamps");
for (const rev of [undefined, 8, 9, 10, 11, 12, 13, 14, 15]) {
  const s = M.matchupGameFor(rev).init(77) as S;
  ok(["queue16", "preview", "refills", "stonesBroken", "prevHeads", "lastRefills", "full"].every((k) => !(k in s)), `matchupRev ${rev ?? "none"}: none of matchupRev 16's state`);
  ok(M.matchupRowsFor(rev) !== 8 || rev === undefined || rev < 9, `matchupRev ${rev ?? "none"}: its own board`);
}
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.matchup);
  ok(!/Overcharge/i.test(help), "the help no longer names Overcharge");
  for (const word of ["fall", "chest", "Stones", "refill"]) ok(new RegExp(word, "i").test(help), `the help explains ${word}`);
  ok(LIVE_BANDS.matchup!.rev === 17 && /matchupRev=17\b/.test(PRACTICE_STAMPS.matchup ?? ""), "the live band and the practice stamps read matchupRev 17"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass)
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 30)) console.log(`  FAIL ${f}`);
  console.log(`gemstone-queue-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`gemstone-queue-check: PASS (${checks} checks)`);
process.exit(0);
