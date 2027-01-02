/**
 * Gemstone matchupRev 17 (2 Jan 2027, the difficulty pass; docs/arcade-standard/matchup.md "matchupRev 17"):
 *  1. The deal: every level deals matchupRev 17 on a seed of its proved bank; arcadePreDifficulty deals matchupRev 16 still.
 *  2. The proof: stored witnesses replay through the server to exactly 200, every part full, each swap at least 30 ticks
 *     after the board settles (HUMAN_LIMITS allow 24). A sample of each level; every one with --full.
 *  3. The levels: matchupRev 16's colours, previews, stones and hints; the targets ask for more of an easier board; every
 *     goal on the ladder is met by the end of a full run.
 *  4. Scoring: 60, 50, 50 and 40 to exactly 200, rounded once; the results lines add up to the score.
 *  5. matchupRev 16 plays and scores as it did: the same boards from the same seeds, its own targets and maximums.
 *
 *   bun scripts/gemstone17-check.ts [--full]
 */
import { MATCHUP_V16_LEVELS, MATCHUP_V17_LEVELS, MATCHUP_V17_MARK, matchupGameFor, matchupGoalsMet, matchupStdParts, matchupV16RulesOf, type MatchupState } from "../src/lib/arcade/matchup";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { MATCHUP_DEAL_V16 } from "../src/lib/duel/matchupDealV16.server";
import { MATCHUP_DEAL_V17 } from "../src/lib/duel/matchupDealV17.server";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { GEM17_BANK } from "./gemstone17-deal";
import { BANK_LEVELS, checkBank } from "./strategy-deal-lib";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};

/* 1. The deal. */
for (const level of BANK_LEVELS) {
  const opts = level === "normal" ? undefined : { level };
  const bank = new Set(MATCHUP_DEAL_V17[level]);
  ok(bank.size === GEM17_BANK.want, `${level}: ${GEM17_BANK.want} different proved seeds (${bank.size})`);
  for (let n = 0; n < 8; n++) {
    const deal = () => generatePuzzle("matchup", opts as never) as unknown as { seed: number; matchupRev: number };
    const now = withSeededRandom(1700 + n, deal);
    ok(now.matchupRev === 17 && bank.has(now.seed), `${level} ${n}: rooms deal matchupRev 17 on a proved seed`);
    ok(now.seed === withSeededRandom(1700 + n, deal).seed, `${level} ${n}: the room seed alone decides the deal`);
    const old = withSeededRandom(1700 + n, () => withDealOptions({ pins: ["arcadePreDifficulty"] }, deal));
    ok(old.matchupRev === 16 && MATCHUP_DEAL_V16[level].includes(old.seed), `${level} ${n}: arcadePreDifficulty deals matchupRev 16 from its own bank`);
  }
}
ok(LIVE_BANDS.matchup!.rev === 17 && /matchupRev=17\b/.test(PRACTICE_STAMPS.matchup ?? ""), "the live band and the practice stamps read matchupRev 17");

/* 2. The proof. */
{
  const r = checkBank(GEM17_BANK, FULL ? 1 : 12);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed > 0, "stored runs were replayed");
  console.log(`  ${r.replayed} of ${r.stored} stored runs replayed to 200`);
}

/* 3. The levels. */
for (const level of BANK_LEVELS) {
  const was = MATCHUP_V16_LEVELS[level];
  const now = MATCHUP_V17_LEVELS[level];
  ok(now.colours === was.colours && now.preview === was.preview && now.stones === was.stones && now.queueStoneOneIn === was.queueStoneOneIn && now.hintS === was.hintS && now.ice <= was.ice, `${level}: the board is matchupRev 16's, with no more ice`);
  ok(now.ladder.length === now.colours && now.ladder.every((v, i) => i === 0 || v >= now.ladder[i - 1]!) && now.full.goals <= now.ladder.length, `${level}: a goal for every colour, in rising order`);
  const s = matchupGameFor(17, level).init(MATCHUP_DEAL_V17[level][0]!) as MatchupState;
  ok(s.queue16 === MATCHUP_V17_MARK && matchupV16RulesOf(s) === now && [...s.goalNeed!].sort((a, b) => a - b).join() === now.ladder.join() && s.ice!.filter(Boolean).length === now.ice, `${level}: the sim plays the table`);
  if (level !== "normal") {
    const reg = GAME_LEVELS.matchup!.levels[level]!.settings as { colours: number; goals: number[]; ice: number; preview: number; stones: number };
    ok(reg.colours === now.colours && reg.goals.join() === now.ladder.join() && reg.ice === now.ice && reg.preview === now.preview && reg.stones === now.stones, `${level}: the registry mirrors the table`);
  }
}
{
  const t = (["easy", "normal", "hard", "expert"] as const).map((l) => MATCHUP_V17_LEVELS[l]);
  ok(t.every((lv, i) => i === 0 || (lv.colours > t[i - 1]!.colours && lv.stones >= t[i - 1]!.stones && lv.full.gems < t[i - 1]!.full.gems && lv.full.refills < t[i - 1]!.full.refills)), "each level up has a harder board and targets to match it");
}

/* 4 and 5. Scoring, on matchupRev 17 and as it was on 16. */
for (const [rev, table, max] of [[17, MATCHUP_V17_LEVELS, [50, 50, 60, 40]], [16, MATCHUP_V16_LEVELS, [40, 65, 65, 30]]] as const)
  for (const level of BANK_LEVELS) {
    const game = matchupGameFor(rev, level);
    const full = table[level].full;
    let idle = game.init((rev === 17 ? MATCHUP_DEAL_V17 : MATCHUP_DEAL_V16)[level][1]!) as MatchupState;
    while (!game.isOver(idle)) idle = game.step(idle, null) as MatchupState;
    ok(game.score(idle) === 0, `matchupRev ${rev} ${level}: an untouched run scores 0`);
    const done = { ...idle, acted: 1, gemsCleared: full.gems, treasures: full.treasure, refills: full.refills, goalLeft: idle.goalNeed!.map((n, i) => (i < full.goals ? 0 : n)) } as MatchupState;
    const p = matchupStdParts(done);
    ok([p.core, p.treasure, p.goals, p.refills].join() === max.join() && game.score(done) === 200, `matchupRev ${rev} ${level}: the parts are ${max.join(", ")} and 200 in all`);
    for (let k = 1; k < 60; k++) {
      const st = { ...done, gemsCleared: (k * 13) % (full.gems + 20), treasures: k % (full.treasure + 1), refills: (k * 7) % (full.refills + 3), goalLeft: idle.goalNeed!.map((n, i) => (i < k % (full.goals + 1) ? 0 : n)) } as MatchupState;
      const exact = max[0] * Math.min(1, st.gemsCleared! / full.gems) + max[1] * Math.min(1, st.treasures! / full.treasure) + max[2] * Math.min(1, matchupGoalsMet(st) / full.goals) + max[3] * Math.min(1, st.refills! / full.refills);
      const q = matchupStdParts(st);
      const sum = q.core + q.treasure + q.goals + q.refills!;
      const lines = revealStdParts("matchup", st)!;
      ok(sum === Math.floor(exact + 1e-9) && game.score(st) === Math.max(1, sum) && lines.reduce((n, l) => n + l.points, 0) === sum && lines.map((l) => l.max).join() === max.join(), `matchupRev ${rev} ${level}: ${sum} is ${exact.toFixed(3)} rounded once, line by line`);
    }
  }
for (const level of BANK_LEVELS) {
  const seed = MATCHUP_DEAL_V16[level][3]!;
  const was = matchupGameFor(16, level).init(seed) as MatchupState;
  const now = matchupGameFor(17, level).init(seed) as MatchupState;
  ok(was.queue16 === 1 && matchupV16RulesOf(was) === MATCHUP_V16_LEVELS[level] && was.cells.join() === now.cells.join() && JSON.stringify(was.queues) === JSON.stringify(now.queues), `${level}: one seed deals both stamps the same board and queues`);
}

if (failures.length) {
  for (const f of [...new Set(failures)].slice(0, 30)) console.log(`  FAIL ${f}`);
  console.log(`gemstone17-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`gemstone17-check: PASS (${checks} checks)`);
process.exit(0);
