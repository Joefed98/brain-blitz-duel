/**
 * speed-demos-check (15 Nov 2026, the Speed overhaul; the merge captain's rule for every overhaul's intro demos):
 *
 *   1. scripts/fixtures/speed-demos.json holds one row for each Speed engine game (Bonk, Tenfall, Pull!), each exactly the
 *      intro_demos columns saveIntroDemoFn writes (game type, seed, the public half, { run }, start and length ticks).
 *   2. Each row's puzzle is the server's fixed intro example deal (the live deal under INTRO_EXAMPLE_SEED, what
 *      practiceGenerateFn answers with example: true), so the save can get it sealed: the stamps rooms deal today.
 *   3. Each run scores exactly what the server's replay says: gradeAnswer's stored score equals the fixture's figure and
 *      the run's own claimed score, and the replay flags nothing (no desync, no bad input).
 *   4. Each run shows play inside the intro's window (taps before length_ticks) and fits the save's size limit.
 *   5. The demo rules (introDemo.functions.ts) play only demos on the dealt stamps (whackRev 8, tenRev 9, clayRev 15), so
 *      older demos stop where the stamp changed.
 *   6. The fixture rebuilds byte for byte from the bots (scripts/speed-demos-record.ts), so it follows the stamps.
 *
 *   bun scripts/speed-demos-check.ts
 */
import { readFileSync } from "node:fs";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { DEMO_LENGTH_TICKS, DEMO_MAX_CHARS, DEMO_START_TICK, runSeed } from "../src/lib/arcade/introDemo";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { WHACK_REV_AGREED } from "../src/lib/arcade/whack";
import { TEN_DROP_STREAM_REV } from "../src/lib/arcade/tenDrop";
import { CLAY_REV_BODY } from "../src/lib/arcade/clayShoot";
import { SPEED_DEMO_FIXTURE, SPEED_DEMO_GAMES, demoPuzzle, recordSpeedDemos, speedDemoText, type SpeedDemoFixture } from "./speed-demos-record";
import type { PuzzleData } from "../src/lib/duel/types";

// 22 Dec 2026: the demos were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026), so the check deals today's games, no pin.

let checks = 0;
const failures: string[] = [];
function ok(cond: unknown, label: string) {
  checks++;
  if (!cond) {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}
const section = (name: string) => console.log(`\n${name}`);

const text = readFileSync(SPEED_DEMO_FIXTURE, "utf8");
const fixture = JSON.parse(text) as SpeedDemoFixture;
const COLUMNS = ["game_type", "seed", "puzzle", "input_log", "start_tick", "length_ticks"].sort().join(",");
const STAMP: Record<string, [string, number]> = { whack: ["whackRev", WHACK_REV_AGREED], tendrop: ["tenRev", TEN_DROP_STREAM_REV], clayshoot: ["clayRev", CLAY_REV_BODY] };
const withoutSeed = (p: unknown) => {
  // Tenfall's stages are drawn per deal since tenRev 9 (section 2 compares the example's exactly), so only their count is a stamp.
  const { seed: _seed, tenStages, ...rest } = p as Record<string, unknown>;
  if (tenStages) rest["tenStages"] = (tenStages as unknown[]).length;
  return JSON.stringify(Object.keys(rest).sort().map((k) => [k, rest[k]]));
};

section("1. One row a game, in the intro_demos shape");
ok(fixture.rows.map((r) => r.game_type).join(",") === SPEED_DEMO_GAMES.join(","), "rows for Bonk, Tenfall and Pull!, once each");
for (const row of fixture.rows) {
  ok(Object.keys(row).sort().join(",") === COLUMNS, `${row.game_type}: exactly the intro_demos columns`);
  ok(Object.keys(row.input_log).join(",") === "run", `${row.game_type}: input_log is { run }`);
  ok(row.start_tick === DEMO_START_TICK && row.length_ticks === DEMO_LENGTH_TICKS, `${row.game_type}: the save's start and length ticks`);
  ok(fixture.proof[row.game_type]?.bot === "elite", `${row.game_type}: the proof names its bot`);
}

section("2. Each puzzle is the server's intro example, on the live stamps");
for (const row of fixture.rows) {
  ok(JSON.stringify(row.puzzle) === JSON.stringify(splitPuzzle(demoPuzzle(row.game_type as (typeof SPEED_DEMO_GAMES)[number])).pub), `${row.game_type}: the intro example deal (INTRO_EXAMPLE_SEED)`);
  const live = splitPuzzle(generatePuzzle(row.game_type as PuzzleData["type"], {})).pub;
  ok(withoutSeed(row.puzzle) === withoutSeed(live), `${row.game_type}: the stamps rooms deal today (${withoutSeed(live)})`);
  const [field, rev] = STAMP[row.game_type]!;
  ok((row.puzzle as unknown as Record<string, unknown>)[field] === rev, `${row.game_type}: ${field} ${rev}`);
  ok(JSON.stringify(splitPuzzle(row.puzzle).pub) === JSON.stringify(row.puzzle), `${row.game_type}: only the public half is stored`);
  const seed = (row.puzzle as unknown as { seed: number }).seed;
  ok(row.seed === seed && runSeed(row.input_log.run) === seed, `${row.game_type}: the row, puzzle and run share seed ${seed}`);
}

section("3. Each run scores exactly what the server's replay says");
for (const row of fixture.rows) {
  const graded = gradeAnswer(row.puzzle, row.input_log.run, 0);
  const claimed = Number.parseInt(row.input_log.run.split("|")[1] ?? "", 10);
  const extra = (graded.extra ?? {}) as Record<string, unknown>;
  ok(graded.score === fixture.proof[row.game_type]!.score, `${row.game_type}: the server's score ${graded.score} is the fixture's ${fixture.proof[row.game_type]!.score}`);
  ok(claimed === graded.score, `${row.game_type}: the run's own claimed score ${claimed} is the server's ${graded.score}`);
  ok(!extra["flagged"], `${row.game_type}: the replay flags nothing`);
  ok(graded.score >= 150, `${row.game_type}: a strong run to watch (${graded.score})`);
}

section("3b. The runs recorded before the level pace (2 Jan 2027, levelPace.ts) still replay exactly");
{
  const before = JSON.parse(readFileSync("scripts/fixtures/archive/dec-2026/speed-demos-pre-level-pace.json", "utf8")) as SpeedDemoFixture;
  ok(before.rows.map((r) => r.game_type).join(",") === SPEED_DEMO_GAMES.join(","), "the three older runs");
  for (const row of before.rows) {
    const graded = gradeAnswer(row.puzzle, row.input_log.run, 0);
    ok(!("paceRev" in row.puzzle), `${row.game_type}: the older run is from before the level pace`);
    ok(graded.score === before.proof[row.game_type]!.score && !((graded.extra ?? {}) as Record<string, unknown>)["flagged"], `${row.game_type}: the older run still scores ${before.proof[row.game_type]!.score} (${graded.score})`);
  }
}

section("3c. The first lap's runs (paceRev 1) still replay exactly");
{
  const first = JSON.parse(readFileSync("scripts/fixtures/archive/dec-2026/speed-demos-level-pace-1.json", "utf8")) as SpeedDemoFixture;
  ok(first.rows.map((r) => r.game_type).join(",") === SPEED_DEMO_GAMES.join(","), "the first lap's three runs");
  for (const row of first.rows) {
    const graded = gradeAnswer(row.puzzle, row.input_log.run, 0);
    ok((row.puzzle as { paceRev?: number }).paceRev === 1, `${row.game_type}: the run is the first lap's`);
    ok(graded.score === first.proof[row.game_type]!.score && !((graded.extra ?? {}) as Record<string, unknown>)["flagged"], `${row.game_type}: the first lap's run still scores ${first.proof[row.game_type]!.score} (${graded.score})`);
  }
}

section("4. Play inside the intro's window, within the save's size");
for (const row of fixture.rows) {
  const events = decodeInputEvents((row.input_log.run.split("~")[0] ?? "").split("|")[2] ?? "");
  const early = events.filter((e) => e.t <= DEMO_LENGTH_TICKS).length;
  ok(early >= 3, `${row.game_type}: ${early} inputs in the first ${DEMO_LENGTH_TICKS} ticks`);
  ok(row.input_log.run.length <= DEMO_MAX_CHARS, `${row.game_type}: the run fits DEMO_MAX_CHARS`);
}

section("5. The demo rules play only the dealt stamps");
{
  const src = readFileSync("src/lib/duel/introDemo.functions.ts", "utf8");
  // 22 Dec 2026: the demos were re-recorded on the stamps rooms deal (Joe, 22 Dec 2026), and each rule names only that stamp.
  ok(/p\.type === "whack" && p\.whackRev !== WHACK_REV_AGREED\) return null/.test(src), "Bonk's demo plays only on whackRev 8");
  ok(/p\.type === "tendrop" && p\.tenRev !== TEN_DROP_STREAM_REV\) return null/.test(src), "Tenfall's demo plays only on tenRev 9 (older demos stop)");
  ok(/p\.type === "clayshoot" && p\.clayRev !== CLAY_REV_BODY\) return null/.test(src), "Pull!'s demo plays only on clayRev 15 (older demos stop)");
  ok(WHACK_REV_AGREED === 8 && TEN_DROP_STREAM_REV === 9 && CLAY_REV_BODY === 15, "the rules' stamps are 8, 9 and 15");
  for (const row of fixture.rows) {
    const [field, rev] = STAMP[row.game_type]!;
    ok((generatePuzzle(row.game_type as PuzzleData["type"], {}) as unknown as Record<string, unknown>)[field] === rev, `${row.game_type}: rooms deal the stamp the rule plays`);
  }
}

section("6. The fixture rebuilds from the bots");
ok(speedDemoText(recordSpeedDemos()) === text, "scripts/fixtures/speed-demos.json rebuilds byte for byte (bun scripts/speed-demos-record.ts)");

if (failures.length) {
  console.log(`\nFAIL speed-demos: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`\nspeed-demos: ${checks} checks passed — Bonk, Tenfall and Pull! demos on whackRev 8, tenRev 9 and clayRev 15, each scoring exactly the server's replay`);
