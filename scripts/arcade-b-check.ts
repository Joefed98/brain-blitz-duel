/**
 * arcade-b-check: "Game changes, Arcade B" (26 Dec 2026, the outside review of every game), five Arcade games each on its
 * own new stamp: Curl Champ curlRev 8, Downhill downhillRev 4, Home Run homerunRev 10, Rainbow Bridge inkRev 20 and Mahjong
 * Solitaire mahjongRev 7. For every game (scripts/arcade-b/):
 *
 *  1. Rooms deal the new stamp at every level from the proved deal; with the arcadePreB era pin, the stamp before.
 *  2. A flawless run reaches exactly 200 on dealt seeds at every level through the server's grade (gradeAnswer),
 *     unflagged, with legal inputs under the real clock, every part full (a sample; every dealt seed with --full).
 *  3. The parts sum to exactly 200, an untouched run scores 0, a tampered claim changes nothing.
 *  4. The live band, the standard's spec, the help and the level mirror (gameLevels.ts) all read the new stamp.
 *  5. The game's own rules (the proof's `rules`).
 *
 *   bun scripts/arcade-b-check.ts [--type=<game id>] [--level=<level>] [--part=k/n] [--full]
 *
 * `--level` proves one level's dealt seeds only (the four can run side by side).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import "../src/lib/duel/wordfallDict.server";
import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { PuzzleType } from "../src/lib/duel/types";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { arcadeBProofFor } from "./arcade-b/proof";
import { LEVELS, phoneAnswer, proofRun, reaches200 } from "./sports-gameplay/proof";

/** The games built, one part each. */
export const BUILT = ["curling", "downhill", "homerun", "inkbridge", "mahjong"] as const;

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const [pk, pn] = (arg("part") ?? "1/1").split("/").map(Number) as [number, number];
const games = arg("type") ? [arg("type")!] : BUILT.filter((_, i) => i % pn === pk - 1);
console.error = () => {}; // the tampered and scripted logs note a desync on every checkpoint

let checks = 0;
let failed = 0;
for (const type of games) {
  const p = await arcadeBProofFor(type);
  const ok = (cond: boolean, label: string) => {
    checks++;
    if (!cond) failed++, console.log(`FAIL ${type}: ${label}`);
  };
  for (const level of LEVELS) {
    if (arg("level") && level !== arg("level")) continue;
    const puzzle = generatePuzzle(type as PuzzleType, { level }, p.laterPin ? { pins: [p.laterPin] } : undefined) as any;
    ok(puzzle[p.field] === p.rev && (puzzle.level ?? "normal") === level, `rooms deal ${p.field} ${p.rev} at ${level} (got ${puzzle[p.field]}, ${puzzle.level ?? "normal"})`);
    ok(p.seeds(level).includes(puzzle.seed) && p.seeds(level).length >= 40, `${level}'s seed comes from its proved deal of ${p.seeds(level).length}`);
    // inkRev 21 (30 Dec 2026) deals on from inkRev 20, so its stamp before is actionPreFeel's.
    const era = type === "inkbridge" ? "actionPreFeel" : "arcadePreB";
    setDealPin(era, true);
    const before = generatePuzzle(type as PuzzleType, { level }) as any;
    setDealPin(era, false);
    ok(before[p.field] === p.rev - 1, `with the era pin, ${level} deals ${p.field} ${p.rev - 1} (got ${before[p.field]})`);
    // A flawless run on dealt seeds.
    const all = p.seeds(level);
    const seeds = all.filter((_, i) => FULL || i % Math.ceil(all.length / 4) === 0);
    let bad = 0;
    let longest = 0;
    for (const seed of seeds) {
      const r = proofRun(p, level, seed);
      longest = Math.max(longest, r.ticks);
      const parts = r.state ? p.parts(r.state) : null;
      if (!reaches200(r) || !parts || parts.some((x) => x.points !== x.max)) {
        bad++;
        if (bad <= 3) console.log(`  ${type} ${level} seed ${seed}: ${r.score}${r.flagged ? " flagged" : ""}${r.legal ? "" : " illegal"} ${parts?.map((x) => `${x.key} ${x.points}/${x.max}`).join(", ")}`);
      }
    }
    ok(bad === 0, `${level}: ${seeds.length - bad} of ${seeds.length} dealt seeds reach 200 with every part full through the server's grade`);
    console.log(`  ${type} ${level}: ${seeds.length - bad}/${seeds.length} dealt seeds at 200, the slowest in ${(longest / 60).toFixed(1)} s`);
    // An untouched run, and a tampered claim.
    const idle = phoneAnswer(p, level, puzzle, []);
    ok((gradeAnswer(puzzle, idle.raw, 0) as any).score === 0, `${level}: an untouched run scores 0`);
    ok((gradeAnswer(puzzle, idle.raw.replace(/^(\d+)\|\d+\|/, "$1|200|"), 0) as any).score === 0, `${level}: a claimed 200 changes nothing`);
  }
  ok(p.spec.field === p.field && p.spec.rev === p.rev && p.spec.parts[0]!.key === "core" && p.spec.parts.reduce((t, x) => t + x.max, 0) === 200, "the parts sum to exactly 200, the core first");
  const band = (LIVE_BANDS as any)[type];
  ok(band?.field === p.field && (p.laterPin ? band.rev > p.rev : band.rev === p.rev && band.std === p.spec), "the live band reads the new stamp and spec");
  ok(p.laterPin ? (ARCADE_STANDARD as any)[type]?.spec.rev > p.rev : (ARCADE_STANDARD as any)[type]?.spec === p.spec, "the arcade standard's registry holds the new spec");
  const help = (PUZZLE_INSTRUCTIONS as any)[type];
  // Changed 1 Jan 2027 (routine consequence of inkRev 22): a game dealt on since is held to its live stamp's parts.
  ok(/Total 200\.$/.test(help.score) && (p.laterPin ? (band.std as typeof p.spec) : p.spec).parts.every((x) => help.score.includes(x.label)), `the help names every part and the total: ${help.score}`);
  ok(!/overcharge/i.test(JSON.stringify(help)), "the help says nothing of Overcharge");
  // Changed 1 Jan 2027 (routine consequence of inkRev 22): the mirror follows the live stamp (ink-pluck-check), as sports-gameplay-check has it.
  if (p.levels && !p.laterPin) {
    const mirror = (GAME_LEVELS as any)[type]?.levels ?? {};
    for (const level of ["easy", "hard", "expert"] as const) ok(JSON.stringify(mirror[level]?.settings) === JSON.stringify(p.levels[level]), `gameLevels mirrors the sim's ${level} settings`);
  }
  p.rules(ok);
}
console.log(`${failed ? "FAIL" : "PASS"} arcade-b-check: ${checks - failed}/${checks} checks over ${games.join(", ") || "no games in this part"}`);
if (failed) process.exit(1);
