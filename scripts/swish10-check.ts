/**
 * swish10-check: Swish's comeback (binRev 10, 18 Dec 2026; docs/arcade-standard/bintoss.md "binRev 10").
 *
 *  1. Rooms: rooms deal binRev 10 from the proved deal at every level (the level stamped off Normal); before the
 *     comeback's deal pin, binRev 9 exactly as before.
 *  2. Levels: GAME_LEVELS mirrors SW_LEVELS; Easy deals one still item a throw and no glass, Normal two, Hard three with
 *     one moving, Expert the cart and combo calls; Easy's mix pays 120 bank points in ten throws.
 *  3. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade of the dealt puzzle,
 *     unflagged (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  4. The sim: deterministic, the same set-ups for every player of a seed, bank points and glass, calls in order, a
 *     tampered claim changes nothing, older stamps keep their own game.
 *  5. The drag: the same drag always makes the same throw, longer is faster, left aims right, a drag that aims
 *     nowhere throws nothing, every throw is inside the sim's input range.
 *  6. The art (CLAUDE.md rule 3): the drawn items, legs, rim and ball are the sim's own shapes in both views.
 *  7. The words: help, the intro line and the instructions name the comeback's parts.
 */
import { readFileSync } from "node:fs";

import "../src/lib/duel/wordfallDict.server";
import { binTossGameFor, BINTOSS_REV_STD } from "../src/lib/arcade/binToss";
import {
  BINTOSS_REV_COMEBACK, BINTOSS_REV_FLICK, SW12_LEVELS, SW_BANK_FULL, SW_FAN, SW_GLASS, SW_GLASS_MIN, SW_INPUT_RANGES, SW_ITEMS, SW_LEVELS, SW_LEVEL_NAMES, SW_PAD,
  SW_THROWS, SW_V_MAX, SW_VZ_MIN, swBankPoints, swCallMet, swInit, swishGame, swItemAt, swSetup, type SwLevel,
} from "../src/lib/arcade/swish10";
import { swCamera, swDragThrow, swScene, swScreen } from "../src/lib/arcade/swishLayout";
import { swBarHeight, swWorldCamera } from "../src/lib/arcade/swish10.renderer";
import { encodeBinTossRun, replayBinTossRun } from "../src/lib/duel/binToss";
import { generateBinToss, pinBinTossPreComeback } from "../src/lib/duel/arcade.server";
import { SWISH_V10_DEAL, swishDealSeedV10 } from "../src/lib/duel/swishDealV10.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { setDealPin } from "../src/lib/duel/dealEra";
import { swOracleRun } from "./swish10-oracle";
import { swish10ProofRun } from "./swish10-deal";

// Written for binRev 10: rooms' deal before the agreed gameplay (binRev 11 since 22 Dec 2026, sports-gameplay-check).
setDealPin("sportsPreGameplay", true);

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}

/* 1. Rooms. */
{
  for (const level of SW_LEVEL_NAMES) {
    const p = generateBinToss(level === "normal" ? undefined : level);
    ok(p.binRev === BINTOSS_REV_COMEBACK && (level === "normal" ? p.level === undefined : p.level === level), `rooms: ${level} deals binRev 10${level === "normal" ? " (no level stamp)" : ` stamped ${level}`}`);
    ok(SWISH_V10_DEAL[level].includes(p.seed), `rooms: ${level}'s seed comes from its proved deal`);
  }
  ok(swishDealSeedV10("hard", 12345) === swishDealSeedV10("hard", 12345), "rooms: the deal's seed is the room seed's, the same for every player");
  pinBinTossPreComeback(true);
  const before = generateBinToss("hard");
  pinBinTossPreComeback(false);
  ok(before.binRev === BINTOSS_REV_STD && before.level === undefined, "rooms: before the comeback's pin, binRev 9 exactly as before (no level)");
  ok(LIVE_BANDS.bintoss.rev === BINTOSS_REV_FLICK && LIVE_BANDS.bintoss.std?.rev === BINTOSS_REV_FLICK, "LIVE_BANDS carries the stamp and spec rooms deal since 23 Dec 2026 (rev 12; sports-controls-check)"); // Changed under Joe's rule of 24 Dec 2026 (binRev 12 is dealt; was BINTOSS_REV_ROUTE)
  const kept = SW_LEVEL_NAMES.map((l) => SWISH_V10_DEAL[l].length);
  ok(kept.every((n) => n >= 250), `the proved deal keeps at least 250 of the 260 candidates at every level (${kept.join(" / ")})`);
}

/* 2. Levels. */
{
  const mirror = GAME_LEVELS["bintoss"]?.levels as Record<string, { settings: unknown }> | undefined;
  for (const level of ["easy", "hard", "expert"] as const)
    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(SW12_LEVELS[level]), `levels: GAME_LEVELS mirrors SW12_LEVELS.${level}, the dealt stamp's`); // Changed under Joe's rule of 24 Dec 2026 (binRev 12 is dealt; was SW11_LEVELS)
  const sample = (level: SwLevel) => Array.from({ length: 40 }, (_, s) => Array.from({ length: SW_THROWS }, (_, n) => swSetup(s * 7919 + 3, n, level))).flat();
  const E = sample("easy"), N = sample("normal"), H = sample("hard"), X = sample("expert");
  ok(E.every((s) => s.items.length === 1 && s.items.every((i) => i.mv === 0 && i.kind !== SW_GLASS) && s.per === 0), "levels: Easy deals one still item a throw, never glass, the bucket still");
  ok(N.every((s) => s.items.length === 2 && s.items.every((i) => i.mv === 0) && s.per === 0), "levels: Normal deals two still items a throw");
  ok(H.every((s) => s.items.length === 3 && s.items.filter((i) => i.mv !== 0).length === 1 && s.per === 0), "levels: Hard deals three items, exactly one moving, the bucket still");
  ok(X.every((s) => s.items.length === 3 && s.per > 0) && X.some((s) => s.calls.some((c) => c.length === 2)), "levels: Expert puts the bucket on its cart and deals combo calls");
  ok(N.some((s) => s.items.some((i) => i.kind === SW_GLASS)), "levels: Normal deals glass");
  let easyBank = true;
  for (let s = 1; s <= 40; s++) {
    let total = 0;
    for (let n = 0; n < SW_THROWS; n++) total += SW_ITEMS[swSetup(s * 104729, n, "easy").items[0]!.kind]!.value;
    if (total !== SW_BANK_FULL) easyBank = false;
  }
  ok(easyBank, `levels: Easy's ten items pay exactly ${SW_BANK_FULL} bank points, so its bank part can be full`);
}

/* 3. The proved deal. */
{
  for (const level of SW_LEVEL_NAMES) {
    const seeds = FULL ? SWISH_V10_DEAL[level] : SWISH_V10_DEAL[level].filter((_, i) => i % 52 === 0);
    let at200 = 0;
    for (const seed of seeds) {
      const r = swish10ProofRun(level, seed);
      if (r.score === 200 && !r.flagged) at200 += 1;
    }
    ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  }
}

/* 4. The sim. */
{
  const seed = SWISH_V10_DEAL.normal[3]!;
  const a = swOracleRun(seed, "normal");
  const b = swOracleRun(seed, "normal");
  ok(a.score === 200 && JSON.stringify(a.state) === JSON.stringify(b.state), "sim: the oracle's run is deterministic and scores 200");
  ok(a.state.throws.length === SW_THROWS && a.state.throws.every((t) => t.in === 1 && t.called === 1), "sim: the oracle sinks ten called shots");
  ok(JSON.stringify(swInit(seed, "expert").setups) === JSON.stringify(swInit(seed, "expert").setups), "sim: the set-ups come from the seed alone");
  const raw = encodeBinTossRun({ seed, claimedScore: 7, events: a.events, endTick: 0, checkpoints: [] });
  ok(replayBinTossRun(seed, raw, BINTOSS_REV_COMEBACK).score === 200, "sim: a tampered claimed score changes nothing");
  // Bank points and glass.
  const items = [{ kind: SW_PAD }, { kind: SW_FAN }, { kind: SW_GLASS }] as never;
  ok(swBankPoints({ items }, [0]) === 10 && swBankPoints({ items }, [0, 1]) === 25 && swBankPoints({ items }, [0, 1, 2]) === 50, "sim: banks add the items' values; glass doubles what came before");
  ok(swBankPoints({ items }, [2]) === SW_GLASS_MIN && swBankPoints({ items }, [2, 0]) === SW_GLASS_MIN + 10, `sim: glass first is worth ${SW_GLASS_MIN}`);
  ok(swCallMet({ calls: [[0], [0, 1]] }, 2, [0, 2, 1]) && !swCallMet({ calls: [[0], [0, 1]] }, 2, [1, 0]) && !swCallMet({ calls: [[0]] }, 0, [0]), "sim: a call is met by its items in order; no call is never met");
  // Moving items move; still ones stay.
  const hard = swSetup(seed, 0, "hard");
  const mover = hard.items.find((i) => i.mv !== 0)!;
  const p0 = swItemAt(mover, 0), p1 = swItemAt(mover, Math.max(1, mover.per >> 2));
  ok(p0.x !== p1.x || p0.z !== p1.z || p0.ang !== p1.ang, "sim: Hard's moving item moves");
  ok(binTossGameFor(10, "hard") === swishGame("hard") && binTossGameFor(9) !== swishGame("normal"), "sim: binRev 10 replays on the comeback's game for its level; binRev 9 keeps its own");
  const g = swishGame("normal");
  ok(g.score(swInit(5, "normal")) === 0, "sim: an untouched round scores 0");
  ok(SW_INPUT_RANGES.length === 1, "sim: one input kind, the throw");
}

/* 5. The drag. */
{
  const cam = swCamera(390, 680);
  const ball = swScreen(cam, swScene(0, 0, 60));
  const t1 = swDragThrow(cam, ball, 0, 60)!;
  const t2 = swDragThrow(cam, ball, 0, 60)!;
  ok(JSON.stringify(t1) === JSON.stringify(t2), "drag: the same drag makes the same throw");
  const short = swDragThrow(cam, ball, 0, 30)!;
  ok(t1.vz > short.vz && Math.abs(t1.vx) <= 2, "drag: a longer drag straight back throws further, straight on");
  const left = swDragThrow(cam, ball, -40, 60)!;
  ok(left.vx > 0, "drag: dragging left aims right");
  ok(swDragThrow(cam, ball, 0, -40) === null && swDragThrow(cam, ball, 0, 3) === null, "drag: a drag forward or too short throws nothing");
  let inRange = true;
  for (let dx = -300; dx <= 300; dx += 25)
    for (let dy = 6; dy <= 600; dy += 25) {
      const t = swDragThrow(cam, ball, dx, dy);
      if (t && (Math.abs(t.vx) > SW_V_MAX || t.vz < SW_VZ_MIN || t.vz > SW_V_MAX)) inRange = false;
    }
  ok(inRange, "drag: every throw a drag makes is inside the sim's input range");
}

/* 6. The art. */
{
  for (const [w, h] of [[390, 792], [375, 615], [430, 860]] as const) {
    const cam = swWorldCamera({ width: w, height: h });
    const c2 = swCamera(w, h - swBarHeight(h));
    ok(JSON.stringify(cam.view) === JSON.stringify(c2.view) && JSON.stringify(cam.proj) === JSON.stringify(c2.proj), `art: ${w}×${h}: the world camera is the canvas less the controls bar`);
  }
  const r2d = readFileSync("src/lib/arcade/swish10.renderer.ts", "utf8");
  const r3d = readFileSync("src/lib/three/games/swish3d.ts", "utf8");
  ok(/const hw = k\.hw \+ grow/.test(r2d) && /k\.hw \* 2, k\.h1/.test(r3d), "art: both views draw each item at its collision half-length and thickness");
  ok(/SW_LEG_R \* 2/.test(r2d) && /CylinderGeometry\(SW_LEG_R, SW_LEG_R/.test(r3d), "art: both views draw the glass stand's legs at their collision radius");
  ok(/ring\(SW_RIM_R, SW_RIM_H\)/.test(r2d) && /TorusGeometry\(SW_RIM_R,/.test(r3d), "art: both views draw the rim at its radius and height");
  ok(/swPx\(cam, p, SW_BALL_R\)/.test(r2d) && /SphereGeometry\(SW_BALL_R/.test(r3d), "art: the ball is drawn at its radius");
  ok(!/from "three"/.test(r2d) && /from "three"/.test(r3d), "art: three.js only in the 3D view (src/lib/three)");
}

/* 7. The words. */
{
  const help = PUZZLE_INSTRUCTIONS.bintoss!;
  const how = JSON.stringify(help.how);
  ok(/Flick the ball/.test(how) && /bank off/.test(how) && /Call/.test(how) && /Glass/.test(how) && /Levels/.test(how), "help: the flick, banks, the call, glass and the levels are named");
  ok(/Baskets/.test(help.score) && !/Bank points|Called shots|All ten/.test(help.score) && /200/.test(help.score), `help: rev 11's one part and 200, no part rev 11 has not: ${help.score}`);
  const intro = INTRO_SCORE.bintoss ?? "";
  ok(intro.replace("{max}", "200").length <= 90 && /off the one you call 20/.test(intro) && /off two 25/.test(intro), `intro: the score line names the one-item and two-item calls within 90 characters (${intro})`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL swish10-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swish10-check: ${checks} checks${FULL ? " (full deal)" : ""}`);
