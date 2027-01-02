/**
 * tilt-timed-check (2 Jan 2027, the difficulty pass; ~40 s, no browser): Tilt's tiltRev 16 (docs/arcade-standard/tilt.md
 * "tiltRev 16"). Its tables are tiltRev 15's to the last wall; only the maze times and what they pay have changed.
 * arcade-difficulty-check tilt replays every deal's winning run to 200 through the server and the older rounds as they were.
 *
 *   bun scripts/tilt-timed-check.ts
 */
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { TILT_REV_PLATES, TILT_RUN_TICKS, TILT_S_PROGRESS_SCALE, type TiltState } from "../src/lib/arcade/tilt";
import { tiltPlateParts, tiltPlatesGame, tiltTimeLeftPoints, tiltTimeShare, tiltV15LevelSettings, tiltV16LevelSettings, TILT_V16_CORE, TILT_V16_STD, TILT_V16_TIME, TILT_V16_TIMES } from "../src/lib/arcade/tiltPlates";
import { parText } from "../src/lib/arcade/tiltTable";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { withSeededRandom } from "../src/lib/duel/random";
import { TILT_DEAL_PLATES } from "../src/lib/duel/tiltDealPlates.server";
import { tiltTimedDeals } from "../src/lib/duel/tiltDealTimed.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { BANK_LEVELS } from "./strategy-deal-lib";

let passed = 0, failed = 0;
const ok = (cond: unknown, label: string) => {
  if (cond) passed++;
  else failed++, console.log(`FAIL ${label}`);
};
const json = JSON.stringify;
const levelOf = (l: (typeof BANK_LEVELS)[number]) => (l === "normal" ? undefined : l);

for (const level of BANK_LEVELS) {
  const deal = (n: number) => withSeededRandom(1600 + n, () => generatePuzzle("tilt", level === "normal" ? undefined : ({ level } as never))) as unknown as { seed: number; tiltRev: number; level?: string };
  for (let n = 0; n < 6; n++) {
    const now = deal(n), old = withDealOptions({ pins: ["arcadePreDifficulty"] }, () => deal(n));
    ok(now.tiltRev === 16 && tiltTimedDeals(level).includes(now.seed) && now.level === levelOf(level), `${level} ${n}: rooms deal tiltRev 16 from its own list`);
    ok(old.tiltRev === TILT_REV_PLATES && TILT_DEAL_PLATES[level].includes(old.seed), `${level} ${n}: arcadePreDifficulty deals tiltRev 15`);
  }
  ok(tiltTimedDeals(level).length >= 110 && tiltTimedDeals(level).every((s) => TILT_DEAL_PLATES[level].includes(s)), `${level}: ${tiltTimedDeals(level).length} of tiltRev 15's proved deals`);
  const game = tiltPlatesGame(levelOf(level), 16), older = tiltPlatesGame(levelOf(level));
  const t = TILT_V16_TIMES[level];
  for (const seed of tiltTimedDeals(level).slice(0, 12)) {
    const a = game.init(seed), b = older.init(seed);
    const bare = (s: TiltState) => json(s.list.map(({ par: _, ...m }) => m));
    ok(bare(a) === bare(b), `${level} ${seed}: tiltRev 15's own mazes`);
    ok(a.list.every((m, i) => m.par === Math.trunc((b.list[i]!.par! * t.par) / 100)), `${level} ${seed}: each maze's time is ${t.par} % of tiltRev 15's`);
    ok(a.list.reduce((sum, m) => sum + m.par!, 0) < TILT_RUN_TICKS, `${level} ${seed}: every maze in its time fits the 90 seconds`);
  }
  if (level !== "normal") ok(json(GAME_LEVELS.tilt!.levels[level]!.settings) === json(tiltV16LevelSettings(level)) && json(Object.keys(tiltV16LevelSettings(level))) === json([...Object.keys(tiltV15LevelSettings(level)), "parNone"]), `${level}: the level registry is the sim's own settings`);

  // A maze's time share: whole inside its time, then down in a straight line, never up, to none.
  const s = game.init(tiltTimedDeals(level)[0]!), all = s.list.length, m = s.list[0]!, none = Math.trunc((m.par! * t.none) / 100);
  ok(tiltTimeShare(m, 1, level) === 1000 && tiltTimeShare(m, m.par!, level) === 1000 && tiltTimeShare(m, m.par! + 1, level) < 1000, `${level}: whole up to the maze's time and less a tick later`);
  ok(tiltTimeShare(m, none - 1, level) > 0 && tiltTimeShare(m, none, level) === 0 && tiltTimeShare(m, 99999, level) === 0, `${level}: none at ${t.none} % of it`);
  let last = 1000, steady = true;
  for (let k = 0; k <= none; k++) {
    const now = tiltTimeShare(m, k, level);
    if (now > last) steady = false;
    last = now;
  }
  ok(steady, `${level}: it never goes up`);

  // The parts: they sum to the spec's 200 and no more, and a slower maze never pays more.
  const at = (ticks: number[], over: Partial<TiltState> = {}) => tiltPlateParts({ ...s, mazes: ticks.length, mazeTicks: ticks, parsMet: ticks.filter((k, i) => k <= s.list[i]!.par!).length, ...over });
  const pars = s.list.map((q) => q.par!);
  ok(at(pars).total === 200 && at(pars).core === TILT_V16_CORE && at(pars).par === TILT_V16_TIME, `${level}: every maze inside its time is 200`);
  ok(at(pars.map((q) => q * 2)).total === TILT_V16_CORE && at([]).total === 0, `${level}: every maze home but slow is ${TILT_V16_CORE}, nothing done is 0`);
  for (let k = 0; k < 40; k++) {
    const ticks = pars.slice(0, 1 + (k % all)).map((q, i) => Math.round((q * (60 + ((k * 37 + i * 53) % 110))) / 100));
    const p = at(ticks, { progMaze: ticks.length, prog: (k * 97) % (TILT_S_PROGRESS_SCALE + 1) });
    ok(p.core + p.par === p.total && p.total <= 200 && at(ticks.map((q) => q + 30)).total <= at(ticks).total, `${level}: run ${k}'s parts add up and 30 ticks slower never pays more`);
  }
  const shown = revealStdParts("tilt", { ...s, mazes: all, mazeTicks: pars, parsMet: all } as never)!;
  ok(json(shown.map((p) => [p.label, p.points, p.max])) === json(TILT_V16_STD.parts.map((p) => [p.label, p.max, p.max])), `${level}: the reveal shows the two parts (${shown.map((p) => `${p.label} ${p.points}`).join(", ")})`);

  // The brass plate: the time left, then the points still on offer, then a dash.
  const plate = (ticks: number) => parText({ ...s, tick: (s.mazeAt ?? 0) + ticks });
  ok(/^\d:\d\d$/.test(plate(1)) && plate(m.par! + 2) === `+${tiltTimeLeftPoints({ ...s, tick: (s.mazeAt ?? 0) + m.par! + 2 })}` && plate(none) === "—", `${level}: the plate counts down the time, then the points, then shows a dash (${plate(1)}, ${plate(m.par! + 2)}, ${plate(none)})`);
  const old = older.init(tiltTimedDeals(level)[0]!);
  ok(parText({ ...old, tick: (old.mazeAt ?? 0) + old.list[0]!.par! + 2 }) === "—", `${level}: tiltRev 15's plate shows its dash as before`);
}
const help = json(PUZZLE_INSTRUCTIONS.tilt);
ok(/brass plate/.test(help) && /points left/.test(help), "the help says where the maze's time is and that the points left count down after it");

console.log(`tilt-timed-check: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
