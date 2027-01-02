/**
 * gemstone-overcharge-check (lane C, set 2, O3, 29 Nov 2026; docs/arcade-standard/matchup.md "matchupRev 15"): Gemstone's
 * Overcharge stamp, matchupRev 15. ~20 s, no browser, no database.
 *
 *  1. The deal: rooms and every level deal matchupRev 15 (the same seeds as matchupRev 14); `matchupPreOvercharge` deals
 *     matchupRev 14 as before; LIVE_BANDS and the practice stamps follow the dealt stamp.
 *  2. The window: one 8 s window a run (480 ticks) from the seed alone, inside 25 %–65 % of the 90 s run, the same at
 *     every level and for every player.
 *  3. The same play: skill-band bot runs (weak, good, elite; every level) on matchupRev 14 replayed on matchupRev 15
 *     tick for tick (board, queues, goals, ice, treasure, the end); only `oc` and `ocExtra` are added. Exactly the gems
 *     cleared inside the window are counted again; the Gems part counts gems + those (capped at its 108); the other four
 *     parts are matchupRev 14's; the score is never lower; a server replay of a matchupRev 15 log grades as the sim says.
 *  4. matchupRev 14 and earlier are untouched: no `oc` on their states and their checksums carry nothing new.
 *  5. The intro demo keeps playing: the stop rule still accepts a demo recorded on matchupRev 14, so the live demo replays
 *     on its own stamp, with no window, while rooms deal 15 (a demo on 15 joins the rule when one is recorded).
 *  6. The words: the help and score list name Overcharge; the reveal's gems line names the gems counted twice.
 *
 *   bun scripts/gemstone-overcharge-check.ts
 */
import {
  matchupCheckpoint,
  matchupGameFor,
  matchupSixParts,
  matchupOcGems,
  MATCHUP_REV_D6,
  MATCHUP_REV_OVERCHARGE,
  MATCHUP_V12_CORE_MAX,
  type MatchupState,
} from "../src/lib/arcade/matchup";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { revealStdParts } from "../src/lib/arcade/revealStdParts";
import { encodeMatchupRun, replayMatchupRun } from "../src/lib/duel/matchup";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { acceptIntroDemo } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData } from "../src/lib/duel/types";
import { bot } from "./arcade-skill-bands/bots/matchup";
import { Human } from "./arcade-skill-bands/human";

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const LEVELS = ["normal", "easy", "hard", "expert"] as const;
const levelOf = (l: string) => (l === "normal" ? undefined : l);

/* 1. The deal */
for (const level of LEVELS) {
  let same = 0;
  for (let n = 0; n < 12; n++) {
    const opts = level === "normal" ? undefined : { level };
    const now = withSeededRandom(9300 + n, () => withDealOptions({ pins: ["matchupPreRefill"] }, () => generatePuzzle("matchup", opts as never))) as unknown as { seed: number; matchupRev: number; level?: string };
    const before = withSeededRandom(9300 + n, () => withDealOptions({ pins: ["matchupPreOvercharge"] }, () => generatePuzzle("matchup", opts as never))) as unknown as { seed: number; matchupRev: number; level?: string };
    if (now.matchupRev === MATCHUP_REV_OVERCHARGE && before.matchupRev === MATCHUP_REV_D6 && now.seed === before.seed && now.level === before.level) same++;
  }
  // Changed 22 Dec 2026 (routine consequence of matchupRev 16): matchupPreRefill deals matchupRev 15 as rooms did.
  ok(same === 12, `${level}: 12 of 12 deals are matchupRev 15 on matchupRev 14's seed; matchupPreOvercharge deals matchupRev 14 (${same})`);
}
ok(LIVE_BANDS.matchup!.rev === MATCHUP_REV_OVERCHARGE + 2, "LIVE_BANDS lists matchupRev 17, matchupRev 15's successor"); // Changed 2 Jan 2027 (matchupRev 17, the difficulty pass); // Changed 22 Dec 2026 (routine consequence of matchupRev 16, docs/gameplay/games/matchup.md)
ok(/matchupRev=17\b/.test(PRACTICE_STAMPS.matchup ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.matchup})`);

/* 2. The window */
{
  const runTicks = matchupGameFor(MATCHUP_REV_OVERCHARGE).runTicks;
  let inside = 0;
  const starts = new Set<number>();
  for (let seed = 1; seed <= 300; seed++) {
    const w = ocWindow(seed * 7919, runTicks);
    starts.add(w.from);
    if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
    for (const l of LEVELS) {
      const s = matchupGameFor(MATCHUP_REV_OVERCHARGE, levelOf(l)).init(seed * 7919);
      if (JSON.stringify(s.oc) !== JSON.stringify(w) || s.ocExtra !== 0) ok(false, `seed ${seed * 7919} ${l}: starts with the seed's window`);
    }
  }
  ok(inside === 300, `300 of 300 windows are 8 s, inside 25 %–65 % of the ${runTicks / 60} s run (${inside})`);
  ok(starts.size > 100, `the start moves with the seed (${starts.size} different starts over 300 seeds)`);
}

/* 3. The same play */
let played = 0;
let withExtra = 0;
for (const level of LEVELS) {
  for (const [i, skill] of (["weak", "good", "elite"] as const).entries()) {
    const seed = 424242 + 1000 * i + LEVELS.indexOf(level);
    const g14 = matchupGameFor(MATCHUP_REV_D6, levelOf(level));
    const g15 = matchupGameFor(MATCHUP_REV_OVERCHARGE, levelOf(level));
    const out = bot({ game: g14, seed, rev: MATCHUP_REV_D6, human: new Human("matchup", seed, skill), fixes: true } as never) as { events?: ArcadeInputEvent[] };
    const events = out.events ?? [];
    const at = new Map(events.map((e) => [e.t, e]));
    const label = `${level} ${skill} seed ${seed}`;
    let a = g14.init(seed);
    let b = g15.init(seed);
    let counted = 0;
    let diverged = false;
    const checkpoints: ReturnType<typeof matchupCheckpoint>[] = [];
    while (!g14.isOver(a) && a.tick < g14.runTicks) {
      const before = b.gemsCleared ?? 0;
      a = g14.step(a, at.get(a.tick + 1) ?? null);
      b = g15.step(b, at.get(b.tick + 1) ?? null);
      if (ocActive(b.oc, b.tick)) counted += (b.gemsCleared ?? 0) - before;
      if (b.tick % 300 === 0) checkpoints.push(matchupCheckpoint(b));
      const { oc: _oc, ocExtra: _x, ...rest } = b;
      if (JSON.stringify(rest) !== JSON.stringify(a)) {
        ok(false, `${label}: matchupRev 15 plays matchupRev 14 tick for tick (differs at tick ${a.tick})`);
        diverged = true;
        break;
      }
    }
    if (diverged) continue;
    played++;
    if ((b.ocExtra ?? 0) > 0) withExtra++;
    ok(g15.isOver(b) === g14.isOver(a), `${label}: both end together`);
    ok(b.ocExtra === counted, `${label}: exactly the gems cleared inside the window are counted again (${b.ocExtra}, ${counted})`);
    const pa = matchupSixParts(a);
    const pb = matchupSixParts(b);
    ok(pb.core >= pa.core && pb.core <= MATCHUP_V12_CORE_MAX, `${label}: Gems part ${pa.core} → ${pb.core}, never above ${MATCHUP_V12_CORE_MAX}`);
    ok(pb.treasure === pa.treasure && pb.goals === pa.goals && pb.ice === pa.ice && pb.big === pa.big, `${label}: treasure, goals, ice and big lines are matchupRev 14's`);
    ok(g15.score(b) >= g14.score(a), `${label}: the score is never lower (${g14.score(a)} → ${g15.score(b)})`);
    const raw = encodeMatchupRun({ seed, claimedScore: g15.score(b), events, endTick: b.tick, checkpoints } as never);
    const err = console.error;
    console.error = () => {};
    const replay = replayMatchupRun(seed, raw, MATCHUP_REV_OVERCHARGE, levelOf(level));
    console.error = err;
    ok(replay.score === g15.score(b) && !replay.flagged, `${label}: the server's replay on matchupRev 15 scores ${g15.score(b)} (${replay.score}${replay.flagged ? ", flagged" : ""})`);
    if (level === "normal" && skill === "elite" && (b.ocExtra ?? 0) > 0) {
      const lines = revealStdParts("matchup", b as unknown as MatchupState);
      const core = lines?.find((p) => p.key === "core");
      ok(!!core && new RegExp(`\\(${matchupOcGems(b)} in Overcharge\\)`).test(core.detail), `the reveal's gems line names them (${core?.detail})`);
    }
  }
}
ok(played === 12 && withExtra > 0, `${played} bot runs replayed on both stamps, ${withExtra} of them with gems in Overcharge`);

/* 4. matchupRev 14 and earlier untouched */
for (const rev of [12, 13, 14]) {
  const s = matchupGameFor(rev).init(4242);
  ok(s.oc === undefined && s.ocExtra === undefined, `matchupRev ${rev}: no Overcharge on its state`);
  ok(matchupCheckpoint({ ...s, oc: undefined, ocExtra: undefined }).checksum === matchupCheckpoint(s).checksum, `matchupRev ${rev}: its checksum carries nothing new`);
}
ok(matchupCheckpoint(matchupGameFor(MATCHUP_REV_OVERCHARGE).init(4242)).checksum !== matchupCheckpoint(matchupGameFor(MATCHUP_REV_D6).init(4242)).checksum, "matchupRev 15's checksum carries the window");

/* 5. The intro demo */
{
  const puzzle = { type: "matchup", seed: 7, matchupRev: MATCHUP_REV_D6 } as unknown as PuzzleData;
  // Changed 22 Dec 2026 (routine consequence of matchupRev 16: another board and rules): only a demo on matchupRev 16 plays.
  ok(acceptIntroDemo("matchup", { puzzle: { ...puzzle, matchupRev: 16 }, input_log: { run: "7|0|" } } as never) !== null, "a demo recorded on matchupRev 16 plays");
  ok(acceptIntroDemo("matchup", { puzzle, input_log: { run: "7|0|" } } as never) === null, "a demo recorded on matchupRev 14 is stopped (the old board and rules)");
  ok(acceptIntroDemo("matchup", { puzzle: { ...puzzle, matchupRev: 13 }, input_log: { run: "7|0|" } } as never) === null, "a demo on matchupRev 13 stays stopped, as before");
}

/* 6. The words */
{
  const help = PUZZLE_INSTRUCTIONS.matchup!;
  // Changed 22 Dec 2026: matchupRev 16 removes Overcharge from the live game, so its help and score list no longer name it.
  ok(!help.how.some((h) => /Overcharge/.test(`${h.action} ${h.detail}`)), "the live help (matchupRev 16) no longer mentions Overcharge");
  ok(help.how.filter((h) => !h.helpOnly).length <= 3, "the intro keeps its three HOW lines");
  ok(!/Overcharge/.test(JSON.stringify(help.score)), "the live score list (matchupRev 16) no longer mentions Overcharge");
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`gemstone-overcharge-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`gemstone-overcharge-check: PASS (${checks} checks)`);
