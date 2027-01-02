/**
 * highrise-overcharge-check (lane C, set 2, O4, 29 Nov 2026; docs/arcade-standard/skyline.md "skylineRev 13"): High
 * Rise's Overcharge stamp, skylineRev 13. ~10 s, no browser, no database.
 *
 *  1. The deal: rooms and every level deal skylineRev 13 on exactly the seed skylineRev 12 dealt (the same proved deal
 *     lists, skylineDealV12.server.ts); `skylinePreOvercharge` deals skylineRev 12 as before; LIVE_BANDS (its spec too)
 *     and the practice stamps follow the dealt stamp.
 *  2. The window: one 8 s window a run (480 ticks) from the seed alone, inside 25 %–65 % of the run, the same at every
 *     level and for every player.
 *  3. The same play: skill-band bot runs (weak, good, elite; every level, on proved deal seeds) on skylineRev 12 replayed
 *     on skylineRev 13 tick for tick (tower, blocks, lives, wind, the end); only `oc` and `ocExtra` are added. Exactly
 *     the floors placed inside the window are counted again; the Floors part counts floors + those (capped at its 140);
 *     perfect drops, streak and gold are skylineRev 12's; the score is never lower; the server's replay of a skylineRev
 *     13 log scores as the sim says; the parts' line names the floors counted twice.
 *  4. skylineRev 12 and earlier are untouched: no `oc` on their states and their checksums carry nothing new.
 *  5. The intro demo keeps playing: the stop rule accepts a demo recorded on skylineRev 12 (the live one, which replays on
 *     its own stamp with no window) or 13 (the dealt stamp and the one before it, as every game's list).
 *  6. The words: the help and the score list name Overcharge.
 *
 *   bun scripts/highrise-overcharge-check.ts
 */
import {
  skylineCheckpoint,
  skylineGameFor,
  skylineOcFloors,
  skylineStdParts,
  SKYLINE_REV_FLOORS,
  SKYLINE_REV_OVERCHARGE,
  SKYLINE_REV_PAIRS, // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the stamp dealt today
  SKYLINE_V9_CORE_MAX,
  type SkylineState,
} from "../src/lib/arcade/skyline";
import { SKYLINE_REV_THROW } from "../src/lib/arcade/skylineThrow"; // 1 Jan 2027: the stamp dealt today
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ocActive, ocWindow, OC_TICKS } from "../src/lib/arcade/overcharge";
import { encodeSkylineRun, replaySkylineRun } from "../src/lib/duel/skyline";
import { skylineDealSeedV12 } from "../src/lib/duel/skylineDealV12.server";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): setDealPin
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { demoRevAccepted } from "../src/lib/duel/introDemo.functions";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { hasScorePart } from "../src/lib/duel/scoreList";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { withSeededRandom } from "../src/lib/duel/random";
import { bot } from "./arcade-skill-bands/bots/skyline";
import { Human } from "./arcade-skill-bands/human";
import { pinSkylinePrePairs } from "../src/lib/duel/arcade.server";

// The rounds before the planned pairs (skylineRev 15, 22 Dec 2026; skyline-pairs-check): this check's stamps, as dealt then.
pinSkylinePrePairs(true);
setDealPin("skylinePreGold", true); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): skylineRev 14 (gold blocks without Overcharge) came between; skylineRev 13 is the deal before it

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
    const now = withSeededRandom(9500 + n, () => generatePuzzle("skyline", opts as never)) as unknown as { seed: number; skylineRev: number; level?: string };
    const before = withSeededRandom(9500 + n, () => withDealOptions({ pins: ["skylinePreOvercharge"] }, () => generatePuzzle("skyline", opts as never))) as unknown as { seed: number; skylineRev: number; level?: string };
    if (now.skylineRev === SKYLINE_REV_OVERCHARGE && before.skylineRev === SKYLINE_REV_FLOORS && now.seed === before.seed && now.level === before.level) same++;
  }
  ok(same === 12, `${level}: 12 of 12 deals are skylineRev 13 on skylineRev 12's seed; skylinePreOvercharge deals skylineRev 12 (${same})`);
}
ok(LIVE_BANDS.skyline!.rev === SKYLINE_REV_THROW && LIVE_BANDS.skyline!.std?.rev === SKYLINE_REV_THROW, "LIVE_BANDS lists skylineRev 16 and its spec"); // Changed 1 Jan 2027 (routine consequence of skylineRev 16) (15 → 16) // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): 13 → 15
ok(/skylineRev=16\b/.test(PRACTICE_STAMPS.skyline ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.skyline})`); // Changed 1 Jan 2027 (routine consequence of skylineRev 16) (15 → 16) // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): 13 → 15

/* 2. The window */
{
  const runTicks = skylineGameFor(SKYLINE_REV_OVERCHARGE).runTicks;
  let inside = 0;
  const starts = new Set<number>();
  for (let seed = 1; seed <= 300; seed++) {
    const w = ocWindow(seed * 7919, runTicks);
    starts.add(w.from);
    if (w.to - w.from === OC_TICKS && w.from >= runTicks / 4 && w.to <= (runTicks * 65) / 100) inside++;
    for (const l of LEVELS) {
      const s = skylineGameFor(SKYLINE_REV_OVERCHARGE, levelOf(l)).init(seed * 7919);
      if (JSON.stringify(s.oc) !== JSON.stringify(w) || s.ocExtra !== 0) ok(false, `seed ${seed * 7919} ${l}: starts with the seed's window`);
    }
  }
  ok(inside === 300, `300 of 300 windows are 8 s, inside 25 %–65 % of the ${runTicks / 60} s run (${inside})`);
  ok(starts.size > 100, `the start moves with the seed (${starts.size} different starts over 300 seeds)`);
}

/* 3. The same play */
const coreOf = (s: SkylineState) => skylineStdParts(s)!.find((p) => p.key === "core")!;
let played = 0;
let withExtra = 0;
for (const level of LEVELS) {
  for (const [i, skill] of (["weak", "good", "elite"] as const).entries()) {
    const seed = skylineDealSeedV12(level, 31 + 7 * i);
    const g12 = skylineGameFor(SKYLINE_REV_FLOORS, levelOf(level));
    const g13 = skylineGameFor(SKYLINE_REV_OVERCHARGE, levelOf(level));
    const out = bot({ game: g12, seed, rev: SKYLINE_REV_FLOORS, human: new Human("skyline", seed, skill), fixes: true } as never) as { taps?: number[] };
    const taps = new Set(out.taps ?? []);
    const label = `${level} ${skill} seed ${seed}`;
    let a = g12.init(seed);
    let b = g13.init(seed);
    let counted = 0;
    let diverged = false;
    const checkpoints: ReturnType<typeof skylineCheckpoint>[] = [];
    while (!g12.isOver(a) && a.tick < g12.runTicks) {
      const before = b.placed;
      const t = a.tick + 1;
      a = g12.step(a, taps.has(t));
      b = g13.step(b, taps.has(t));
      if (ocActive(b.oc, b.tick)) counted += b.placed - before;
      if (b.tick % 300 === 0) checkpoints.push(skylineCheckpoint(b));
      const { oc: _oc, ocExtra: _x, ...rest } = b;
      if (JSON.stringify(rest) !== JSON.stringify(a)) {
        ok(false, `${label}: skylineRev 13 plays skylineRev 12 tick for tick (differs at tick ${a.tick})`);
        diverged = true;
        break;
      }
    }
    if (diverged) continue;
    played++;
    if ((b.ocExtra ?? 0) > 0) withExtra++;
    ok(g13.isOver(b) === g12.isOver(a), `${label}: both end together`);
    ok(b.ocExtra === counted, `${label}: exactly the floors placed inside the window are counted again (${b.ocExtra}, ${counted})`);
    const pa = skylineStdParts(a)!;
    const pb = skylineStdParts(b)!;
    ok(coreOf(b).points >= coreOf(a).points && coreOf(b).points <= SKYLINE_V9_CORE_MAX, `${label}: Floors part ${coreOf(a).points} → ${coreOf(b).points}, never above ${SKYLINE_V9_CORE_MAX}`);
    ok(pa.filter((p) => p.key !== "core").every((p) => pb.find((q) => q.key === p.key)?.points === p.points), `${label}: perfect drops, streak and gold are skylineRev 12's`);
    ok(g13.score(b) >= g12.score(a), `${label}: the score is never lower (${g12.score(a)} → ${g13.score(b)})`);
    if (skylineOcFloors(b)) ok(coreOf(b).detail.includes(`(${skylineOcFloors(b)} in Overcharge)`), `${label}: the Floors line names them (${coreOf(b).detail})`);
    const raw = encodeSkylineRun({ seed, claimedScore: g13.score(b), inputs: [...taps].sort((x, y) => x - y), endTick: b.tick, checkpoints });
    const err = console.error;
    console.error = () => {};
    const replay = replaySkylineRun(seed, raw, SKYLINE_REV_OVERCHARGE, levelOf(level));
    console.error = err;
    ok(replay.score === g13.score(b) && !replay.flagged, `${label}: the server's replay on skylineRev 13 scores ${g13.score(b)} (${replay.score}${replay.flagged ? ", flagged" : ""})`);
  }
}
ok(played === 12 && withExtra > 0, `${played} bot runs replayed on both stamps, ${withExtra} of them with floors in Overcharge`);

/* 4. skylineRev 12 and earlier untouched */
for (const rev of [10, 11, 12]) {
  const s = skylineGameFor(rev).init(4242);
  ok(s.oc === undefined && s.ocExtra === undefined, `skylineRev ${rev}: no Overcharge on its state`);
  ok(skylineCheckpoint({ ...s, oc: undefined, ocExtra: undefined }).checksum === skylineCheckpoint(s).checksum, `skylineRev ${rev}: its checksum carries nothing new`);
}
ok(skylineCheckpoint(skylineGameFor(SKYLINE_REV_OVERCHARGE).init(4242)).checksum !== skylineCheckpoint(skylineGameFor(SKYLINE_REV_FLOORS).init(4242)).checksum, "skylineRev 13's checksum carries the window");

/* 5. The intro demo keeps playing */
ok(demoRevAccepted("skyline", SKYLINE_REV_THROW) && !demoRevAccepted("skyline", SKYLINE_REV_PAIRS) && !demoRevAccepted("skyline", 12) && !demoRevAccepted("skyline", 13), "a demo recorded on skylineRev 16 plays; one on 12, 13 or 15 stays stopped"); // Changed 1 Jan 2027 (routine consequence of skylineRev 16) (15 → 16) // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the intro plays only today's stamp
ok(!demoRevAccepted("skyline", 11), "a demo on skylineRev 11 stays stopped (the list is the dealt stamp and the one before it)");

/* 6. The words */
{
  const help = PUZZLE_INSTRUCTIONS.skyline!;
  // skylineRev 15 (22 Dec 2026) dropped Overcharge, so the live help must not name it.
  ok(!/overcharge/i.test(JSON.stringify(help.how)), "the live help no longer names Overcharge");
  ok(!/overcharge/i.test(JSON.stringify(help.score)) && hasScorePart(help.score, "Height", 160) && hasScorePart(help.score, "Level floors", 40), "the live score list is skylineRev 16's, with no Overcharge"); // Changed 1 Jan 2027 (routine consequence of skylineRev 16) (was /5 for every floor that lands/)
}

if (failures.length) {
  for (const f of failures) console.log(`  FAIL ${f}`);
  console.log(`highrise-overcharge-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`highrise-overcharge-check: PASS (${checks} checks)`);
