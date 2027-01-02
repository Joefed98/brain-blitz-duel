/**
 * The Retro redesign's Rally and Tempo stamps (18 Dec 2026; docs/arcade-standard/rally.md "rallyRev 16",
 * docs/arcade-standard/beat.md "beatRev 15"; Joe's gallery #711 and his scoring of 13 Dec 2026):
 *
 *   1. Older rounds replay exactly as recorded on main bf811eed, before any code change: Rally rallyRev 15 at every level
 *      and 14, 13, 12 (scripts/fixtures/rally-redesign-legacy.json.gz), Tempo beatRev 14 at every level and 13, 12
 *      (scripts/fixtures/beat-redesign-legacy.json.gz): score, verdict, stored extra and the final checkpoint.
 *   2. Rooms deal rallyRev 16 and beatRev 15 at every level; the era pins deal the stamps before them; the help, the
 *      reveal (LIVE_BANDS, the standard entry) and practice name the new stamps; each spec's parts sum to 200.
 *   3. Rally's proved deals: every stored witness (a tenth; all with CHECKS_FULL=1) replays to exactly 200 through the
 *      server at its level, the deal file rebuilds from them and real deals come from the level's list.
 *   4. Rally's rules: a return is placed once (corner 3, pad 2, elsewhere 1), a gold target pays 5 only to a ball
 *      returned after the run's first return, a missed ball ends the streak; across every witness no target is ever
 *      scored before the second return.
 *   5. Tempo: every dealt seed at every level (beatDealV13, a third; all with CHECKS_FULL=1) scores exactly 200 on
 *      beatRev 15 by the flawless player held to the human limits through the server; beatRev 15 plays beatRev 14 tick
 *      for tick, only the streak and accuracy maxima moved.
 *
 *   bun scripts/rally-tempo-redesign-check.ts [--full]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  RALLY_REV_OVERCHARGE,
  RALLY_REV_PLACE,
  RALLY_STD_SPEC_V16,
  RALLY_V16_BALL_R,
  RALLY_V16_LINES,
  RALLY_WORLD_W,
  rallyBonusCount,
  rallyGameFor,
  rallyStdParts,
  rallyV16Corner,
  type RallyState,
} from "../src/lib/arcade/rally";
import { BEAT_BUILD_STD, BEAT_REV_DEALT } from "../src/lib/arcade/beatSong";
import { BEAT_REV_OVERCHARGE, BEAT_REV_STREAK25, BEAT_STD_SPEC_V15, beatGameFor, beatStdParts } from "../src/lib/arcade/beat";
import { RALLY_ATTACK_STD, RALLY_REV_ATTACK } from "../src/lib/arcade/rallyAttack";
import { setDealPin } from "../src/lib/duel/dealEra";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ARCADE_STANDARD } from "../src/lib/arcade/standard";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import { BEAT_DEAL_V13 } from "../src/lib/duel/beatDealV13.server";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { FULL, dealSection, finish, legacySection, ok, section, stampSection } from "./ladder-check-lib";
import { readWitnesses } from "./ladder-deal-lib";
import { RALLY_REDESIGN_LEGACY } from "./rally-redesign-legacy-record";
import { BEAT_REDESIGN_LEGACY } from "./beat-redesign-legacy-record";
import { RALLY_REDESIGN_DEAL_PLAN } from "./rally-redesign-deal";
import { beatFinalCheckpoint, stableExtra, type BeatLegacyFixture } from "./beat-ladder-legacy-record";
import { playDealt } from "./d5-ladder-lib";

const started = performance.now();
const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];
const json = (x: unknown) => JSON.stringify(x);

legacySection(RALLY_REDESIGN_LEGACY);
section("1b. Tempo's older rounds replay exactly as recorded (scripts/fixtures/beat-redesign-legacy.json.gz)");
{
  const legacy = JSON.parse(gunzipSync(readFileSync(BEAT_REDESIGN_LEGACY)).toString()) as BeatLegacyFixture;
  let same = 0;
  for (const r of legacy.runs) {
    const p = JSON.parse(r.puzzle) as PuzzleData;
    const g = gradeAnswer(p, r.raw, 0);
    const good = g.score === r.score && g.isCorrect === r.isCorrect && stableExtra(g.extra) === r.extra && json(beatFinalCheckpoint(p, r.raw)) === json(r.checkpoint);
    if (good) same++;
    else ok(false, `beat legacy ${r.level} beatRev ${r.rev} n=${r.n} ${r.kind}: ${r.score} → ${g.score}`);
  }
  ok(same === legacy.runs.length && legacy.runs.length === 92, `beat: ${same} of ${legacy.runs.length} legacy runs (${legacy.recordedOn}) grade and checkpoint exactly as recorded`);
  ok(legacy.runs.some((r) => r.rev === 14 && r.score === 200), "beat: the fixture holds beatRev 14 runs at 200 (the flawless player)");
}

// Rooms deal rallyRev 17 since 22 Dec 2026 (rally17-check): rallyRev 16's own proofs run on its deal pin.
setDealPin("rallyPreAttack", true);
stampSection("rally", "rallyRev", RALLY_REV_PLACE, RALLY_REV_OVERCHARGE, "rallyPreRedesign");
// Rooms deal beatRev 16 since 22 Dec 2026 (beat16-check): beatRev 15's own proofs run on its deal pin.
setDealPin("beatPreSong", true);
stampSection("beat", "beatRev", BEAT_REV_STREAK25, BEAT_REV_OVERCHARGE, "beatPreRedesign");
section("2b. The help, the reveal and practice read the new stamps");
{
  ok(LIVE_BANDS.rally.rev === RALLY_REV_ATTACK && LIVE_BANDS.rally.std === RALLY_ATTACK_STD, `LIVE_BANDS: Rally on rallyRev ${RALLY_REV_ATTACK} with its spec`);
  ok(LIVE_BANDS.beat.rev === BEAT_REV_DEALT && LIVE_BANDS.beat.std === BEAT_BUILD_STD, `LIVE_BANDS: Tempo on beatRev ${BEAT_REV_DEALT} with its spec`);
  ok(ARCADE_STANDARD.rally.spec === RALLY_ATTACK_STD && ARCADE_STANDARD.beat.spec === BEAT_BUILD_STD, "the standard entries' specs are the dealt stamps'");
  ok(stdSpecMax(RALLY_STD_SPEC_V16) === 200 && stdSpecMax(BEAT_STD_SPEC_V15) === 200, `each spec's parts sum to 200 (${stdSpecMax(RALLY_STD_SPEC_V16)}, ${stdSpecMax(BEAT_STD_SPEC_V15)})`);
  ok(json(RALLY_STD_SPEC_V16.parts.map((p) => [p.key, p.max])) === json([["core", 150], ["streak", 50]]), "Rally: Points 150 + Best streak 50");
  ok(json(BEAT_STD_SPEC_V15.parts.map((p) => [p.key, p.max])) === json([["core", 120], ["fever", 25], ["gold", 15], ["double", 15], ["streak", 25]]), "Tempo: the Perfect streak 25 (was 15), accuracy 120 (was 130)");
  ok(PRACTICE_STAMPS.rally?.includes(`rallyRev=${RALLY_REV_ATTACK}`) && PRACTICE_STAMPS.beat?.includes(`beatRev=${BEAT_REV_DEALT}`), "practice deals the new stamps");
}

dealSection(RALLY_REDESIGN_DEAL_PLAN);

section("4. Rally's rules on rallyRev 16");
{
  const g = rallyGameFor(RALLY_REV_PLACE);
  const s0 = g.init(301794028);
  ok(s0.place === 1 && s0.placePts === 0 && s0.bestStreak === 0, "the start carries the marker and zeroed counters");
  const W = s0.worldW ?? RALLY_WORLD_W;
  const corner = rallyV16Corner(W);
  // A ball placed by hand: still to be placed (ret 1) or also allowed a gold target (ret 3), moving straight up.
  const aimed = (x: number, y: number, ret: number, tick = s0.tick): RallyState => ({ ...s0, tick, x: x * 256, y: y * 256, vx: 0, vy: -3 * 256, spin: 0, spun: 0, ret, golds: [], entries: [] });
  const run = (s: RallyState, n: number): RallyState => {
    for (let i = 0; i < n && !g.isOver(s); i++) s = g.step(s, null);
    return s;
  };
  const c = run(aimed(corner.w - 20, corner.y + 30, 1), 40);
  ok(c.corners === 1 && c.placePts === 3 && c.ret === 0, `a return into a far corner scores 3 once (${c.corners} corner, ${c.placePts} points)`);
  const c2 = run(aimed(W - corner.w + 20, corner.y + 30, 1), 40);
  ok(c2.corners === 1 && c2.placePts === 3, "the right corner the same");
  // A live pad clear of the corners (a pad inside a corner's box is placed as the corner, which the ball reaches first).
  const spot = (s0.live ?? []).find((i) => (s0.spots ?? [])[i]! > corner.w + 20 && (s0.spots ?? [])[i]! < W - corner.w - 20);
  ok(spot !== undefined, "the deal's first pads include one clear of the corners");
  if (spot !== undefined) {
    const padX = (s0.spots ?? [])[spot]!;
    const p = run(aimed(padX, corner.y + 60, 1), 120);
    ok((p.targetHits ?? 0) === 1 && p.placePts === 2, `a return into a pink pad scores 2 (${p.targetHits} pad, ${p.placePts} points)`);
  }
  const mid = Math.trunc(W / 2);
  const onPad = (s0.live ?? []).some((i) => Math.abs((s0.spots ?? [])[i]! - mid) < 40);
  if (!onPad) {
    const m = run(aimed(mid, corner.y + 60, 1), 120);
    ok(m.plain === 1 && m.placePts === 1, `a return elsewhere on the far wall scores 1 (${m.placePts})`);
  }
  const u = run(aimed(mid, corner.y + 60, 0), 120);
  ok((u.placePts ?? 0) === 0, "a ball that is not a return (served, or placed already) scores nothing at the far wall");
  // The gold target: a returned ball aimed straight through its centre while it is up.
  const target = (s0.bonus ?? [])[0];
  ok(Boolean(target), "the deal schedules gold targets");
  if (target) {
    const first = run(aimed(target.x, target.y + RALLY_V16_BALL_R + 20, 1, target.tick + 1), 20);
    ok(rallyBonusCount(first) === 0, "the run's first return never scores a gold target (ret 1 through the target: no score)");
    const later = run(aimed(target.x, target.y + RALLY_V16_BALL_R + 20, 3, target.tick + 1), 20);
    ok(rallyBonusCount(later) === 1 && (later.placePts ?? 0) >= 5, `a later return through it scores 5 more (${later.placePts})`);
  }
  // Every witness: no gold target before the second return; the streak never above the returns; the parts as stated.
  const data = readWitnesses(RALLY_REDESIGN_DEAL_PLAN.witnessFile);
  const every = FULL ? 1 : 10;
  let checked = 0;
  let early = 0;
  let wrong = 0;
  data.witnesses.forEach((w, i) => {
    if (i % every !== 0) return;
    checked++;
    const game = rallyGameFor(RALLY_REV_PLACE, w.level === "normal" ? null : w.level);
    let s = game.init(w.seed);
    const byTick = new Map<number, unknown>();
    for (const e of w.events as { t: number }[]) byTick.set(e.t, e);
    while (!game.isOver(s)) {
      const was = rallyBonusCount(s);
      s = game.step(s, (byTick.get(s.tick + 1) ?? null) as never);
      if (rallyBonusCount(s) > was && s.hits + s.goldHits < 2) early++;
      if ((s.bestStreak ?? 0) > s.hits + s.goldHits) wrong++;
    }
    const parts = rallyStdParts(s)!;
    const l = RALLY_V16_LINES[w.level];
    if (parts.reduce((t, p) => t + p.points, 0) !== 200 || (s.bestStreak ?? 0) < l.streakFull) wrong++;
  });
  console.log(`  ${checked} Rally witnesses replayed: ${early} early gold targets, ${wrong} inconsistent`);
  ok(checked > 0 && early === 0 && wrong === 0, `${checked} witnesses (every ${every === 1 ? "one" : `${every}th`}): no gold target before the second return (${early}), streaks and parts consistent (${wrong})`);
}

section("5. Tempo on beatRev 15");
{
  const every = FULL ? 1 : 3;
  let checked = 0;
  const bad: string[] = [];
  for (const level of LEVELS) {
    const seeds = BEAT_DEAL_V13[level];
    for (let i = 0; i < seeds.length; i += every) {
      checked++;
      const puzzle = { type: "beat", seed: seeds[i]!, beatRev: BEAT_REV_STREAK25, ...(level !== "normal" ? { level } : {}) } as unknown as PuzzleData;
      const r = await playDealt("beat", puzzle, "perfect");
      if (r.score !== 200) bad.push(`${level} ${seeds[i]}: ${r.score}`);
    }
  }
  console.log(`  ${checked} Tempo seeds proved on beatRev 15, ${bad.length} short of 200`);
  ok(bad.length === 0 && checked > 0, `${checked} dealt seeds (every ${every === 1 ? "one" : `${every}rd`} at every level) score exactly 200 on beatRev 15 through the server${bad.length ? `: ${bad.slice(0, 5).join("; ")}` : ""}`);
  // beatRev 15 is beatRev 14 tick for tick: the same state but for its marker; only the two maxima moved.
  for (const level of LEVELS) {
    const seed = BEAT_DEAL_V13[level][0]!;
    const lv = level === "normal" ? null : level;
    const g14 = beatGameFor(BEAT_REV_OVERCHARGE, lv);
    const g15 = beatGameFor(BEAT_REV_STREAK25, lv);
    let a = g14.init(seed);
    let b = g15.init(seed);
    let same = json({ ...a, s25: 1 }) === json(b);
    for (let t = 0; t < 600 && same; t++) {
      a = g14.step(a, null);
      b = g15.step(b, null);
      same = json({ ...a, s25: 1 }) === json(b);
    }
    ok(same, `${level}: beatRev 15 plays beatRev 14 tick for tick (its state plus s25: 1)`);
    const p14 = beatStdParts(a)!;
    const p15 = beatStdParts(b)!;
    ok(json(p14.map((p) => p.key)) === json(p15.map((p) => p.key)) && p15.every((p, i) => p.key === "core" || p.key === "streak" || p.points === p14[i]!.points), `${level}: the fever, golden-note and double parts are beatRev 14's`);
  }
}

finish(started);
