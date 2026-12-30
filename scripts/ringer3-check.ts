/**
 * ringer3-check: Ringer's comeback (alleyRollRev 3, 18 Dec 2026; docs/arcade-standard/alleyroll.md "alleyRollRev 3").
 *
 *  1. Rooms: rooms deal rev 3 from the proved deal at every level (the level stamped off Normal); before the comeback's
 *     deal pin, rev 2 exactly as before.
 *  2. Levels: GAME_LEVELS mirrors AR3_LEVELS; Easy's ring turns slowest and its cups are widest, Hard reverses with a
 *     warning and pulses the lanes, Expert has the second ring, the pin and a dead panel.
 *  3. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade of the dealt puzzle,
 *     unflagged (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  4. The sim: deterministic, the same layout for every player of a seed, a called cup pays 120, a bank flags, a dead
 *     panel pays 0, spin bends the roll, a tampered claim changes nothing.
 *  5. The swipe: the same path always makes the same input; straight is no spin, a bend right spins right, faster is
 *     more power, the release clamps.
 *  6. The art (CLAUDE.md rule 3): the drawn cups, pockets and ball are the sim's own shapes through the one camera.
 *  7. The words: help, the intro line and the instructions name the comeback's parts.
 */
import { readFileSync } from "node:fs";

import "../src/lib/duel/wordfallDict.server";
import { ALLEYROLL_REV_RINGER, AR2_POCKET_R, AR_BALL_R, alleyRollGameFor } from "../src/lib/arcade/alleyroll";
import {
  ALLEYROLL_REV_COMEBACK, ALLEYROLL_REV_FEEL, ALLEYROLL_REV_SUM, AR4_LEVELS, AR3_CALLED_POINTS, AR3_CUP_POINTS, AR3_F_BANK, AR3_F_CALLED, AR3_F_DEAD, AR3_LEVELS, AR3_LEVEL_NAMES, AR3_REVERSE_WARN,
  ar3Layout, ar3RingDir, arInitV3, ringer3Game, type Ar3Level,
} from "../src/lib/arcade/ringer3";
import { ringer3SwipeInput, ringer3SwipeSpin } from "../src/lib/arcade/alleyrollSwipe";
import { r3Camera, r3LaneAt, r3Lane, r3Screen } from "../src/lib/arcade/ringer3Layout";
import { r3BarHeight, r3WorldCamera } from "../src/lib/arcade/ringer3.renderer";
import { encodeAlleyRollRun, replayAlleyRollRun } from "../src/lib/duel/alleyroll";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generateAlleyRoll, pinAlleyRollPreComeback } from "../src/lib/duel/sports.server";
import { RINGER_V3_DEAL, ringerDealSeedV3 } from "../src/lib/duel/ringerDealV3.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { ringer3OracleEvents, ringer3OracleRun } from "./ringer3-oracle";
import { ringer3ProofRun } from "./ringer3-deal";

// Written for alleyRollRev 3: rooms' deal before the agreed gameplay (rev 4 since 22 Dec 2026, sports-gameplay-check).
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
  for (const level of AR3_LEVEL_NAMES) {
    const p = generateAlleyRoll(level === "normal" ? undefined : level);
    ok(p.alleyRollRev === ALLEYROLL_REV_COMEBACK && (level === "normal" ? p.level === undefined : p.level === level), `rooms: ${level} deals alleyRollRev 3${level === "normal" ? " (no level stamp)" : ` stamped ${level}`}`);
    ok(RINGER_V3_DEAL[level].includes(p.seed), `rooms: ${level}'s seed comes from its proved deal`);
  }
  ok(ringerDealSeedV3("hard", 12345) === ringerDealSeedV3("hard", 12345), "rooms: the deal's seed is the room seed's, the same for every player");
  pinAlleyRollPreComeback(true);
  const before = generateAlleyRoll("hard");
  pinAlleyRollPreComeback(false);
  ok(before.alleyRollRev === ALLEYROLL_REV_RINGER && before.level === undefined, "rooms: before the comeback's pin, rev 2 exactly as before (no level)");
  ok(LIVE_BANDS.alleyroll.rev === ALLEYROLL_REV_FEEL && LIVE_BANDS.alleyroll.std?.rev === ALLEYROLL_REV_FEEL, "LIVE_BANDS carries the stamp and spec rooms deal since 30 Dec 2026 (rev 5; sports-feel-check)");
  ok(Object.values(RINGER_V3_DEAL).every((seeds) => seeds.length === 260), "the proved deal keeps all 260 candidates at every level");
}

/* 2. Levels. */
{
  const mirror = GAME_LEVELS["alleyroll"]?.levels as Record<string, { settings: unknown }> | undefined;
  for (const level of ["easy", "hard", "expert"] as const)
    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(AR4_LEVELS[level]), `levels: GAME_LEVELS mirrors AR4_LEVELS.${level}, the dealt stamp's`);
  const E = AR3_LEVELS.easy, N = AR3_LEVELS.normal, H = AR3_LEVELS.hard, X = AR3_LEVELS.expert;
  ok(E.speed[1] < N.speed[0] && E.catchR > N.catchR && E.guide && !N.guide, "levels: Easy's ring is slower, its cups wider, and it has the aim guide");
  ok(H.reverse && H.pulse && H.catchR < N.catchR && !N.reverse && !N.pulse, "levels: Hard reverses, pulses its lanes and narrows the cups");
  ok(X.rings === 2 && X.pin && X.dead && H.rings === 1 && !H.pin && !H.dead, "levels: Expert adds the second ring, the pin and a dead panel");
  const l = ar3Layout(77, "hard");
  let warned = true;
  let flips = 0;
  for (let t = 1; t < 3600; t++) {
    const a = ar3RingDir(l, t - 1).dir;
    const b = ar3RingDir(l, t).dir;
    if (a !== b) {
      flips += 1;
      if (!ar3RingDir(l, t - AR3_REVERSE_WARN).warn && t > AR3_REVERSE_WARN) warned = false;
    }
  }
  ok(flips > 3 && warned, `levels: Hard's ring reverses (${flips} times in a round) and each is warned a second ahead`);
  const x = ar3Layout(77, "expert");
  ok(x.rings.length === 2 && Math.sign(x.rings[0]!.speed) !== Math.sign(x.rings[1]!.speed) && x.pinX !== null && x.dead >= 0, "levels: Expert's two rings turn opposite ways; the pin and the dead panel are seeded");
}

/* 3. The proved deal. */
{
  for (const level of AR3_LEVEL_NAMES) {
    const seeds = FULL ? RINGER_V3_DEAL[level] : RINGER_V3_DEAL[level].filter((_, i) => i % 26 === 0);
    let at200 = 0;
    for (const seed of seeds) {
      const r = ringer3ProofRun(level, seed);
      if (r.score === 200 && !r.flagged) at200 += 1;
    }
    ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  }
}

/* 4. The sim. */
{
  const level: Ar3Level = "normal";
  const seed = RINGER_V3_DEAL.normal[3]!;
  const a = ringer3OracleRun(seed, level).result!;
  const b = ringer3OracleRun(seed, level).result!;
  ok(a.score === 200 && JSON.stringify(a.state) === JSON.stringify(b.state), "sim: the oracle's run is deterministic and scores 200");
  const balls = a.state.balls;
  ok(balls.filter((x) => ((x.f ?? 0) & AR3_F_CALLED) !== 0).every((x) => x.points === AR3_CALLED_POINTS) && a.called >= 5, "sim: a called cup pays 120 (twice the 60)");
  ok(balls.filter((x) => ((x.f ?? 0) & AR3_F_BANK) !== 0).length >= 4 && a.banks >= 4, "sim: bank shots are flagged and counted");
  ok(ar3Layout(seed, level).seed === (seed >>> 0) && JSON.stringify(ar3Layout(seed, "expert")) === JSON.stringify(ar3Layout(seed, "expert")), "sim: the layout comes from the seed alone");
  const events = ringer3OracleEvents(seed, level)!;
  const raw = encodeAlleyRollRun({ seed, claimedScore: 7, events, endTick: 0, checkpoints: [] });
  ok(replayAlleyRollRun(seed, raw, ALLEYROLL_REV_COMEBACK, level).score === 200, "sim: a tampered claimed score changes nothing");
  // Spin bends the roll: the same release, angle and power with spin ends further across.
  const game = ringer3Game("normal");
  const roll = (d: number) => {
    let s = game.init(seed);
    while (s.tick < 20) s = game.step(s, null);
    s = game.step(s, { t: s.tick + 1, k: 1, a: 0, b: 0, c: 3000, d });
    for (let i = 0; i < 40; i++) s = game.step(s, null);
    return s.x;
  };
  ok(roll(6) > roll(0) && roll(-6) < roll(0), "sim: spin to the right ends the roll further right, spin to the left further left");
  // Expert's dead panel: a ball whose bank hits it scores 0 (some flagged ball in a fuzzed expert run).
  let deadSeen = false;
  for (let s0 = 1; s0 < 40 && !deadSeen; s0++) {
    const g = ringer3Game("expert");
    let s = g.init(s0);
    let n = 0;
    while (!g.isOver(s) && s.tick < 3600) {
      const ready = s.phase === 0 && s.tick - s.phaseTick > 20;
      s = g.step(s, ready ? { t: s.tick + 1, k: 1, a: ((s0 * 37 + n * 53) % 160) - 80, b: ((s0 * 11 + n * 29) % 400) - 200, c: 3400, d: 0 } : null);
      if (ready) n += 1;
    }
    deadSeen = s.balls.some((x) => ((x.f ?? 0) & AR3_F_DEAD) !== 0 && x.points === 0);
  }
  ok(deadSeen, "sim: Expert's dead panel takes a ball that banks off it (it scores 0)");
  ok(alleyRollGameFor(3, "hard") === ringer3Game("hard") && alleyRollGameFor(2) !== ringer3Game("normal"), "sim: rev 3 replays on the comeback's game for its level; rev 2 keeps its own");
  ok(AR3_CUP_POINTS * 2 === AR3_CALLED_POINTS, "sim: the called cup is the cup ×2");
  ok(arInitV3(5, "easy").r3.catchR === AR3_LEVELS.easy.catchR, "sim: the level's catch radius is the layout's");
}

/* 5. The swipe. */
{
  const straight = Array.from({ length: 9 }, (_, i) => ({ x: 200, y: 700 - i * 30 }));
  const bendRight = Array.from({ length: 9 }, (_, i) => ({ x: 200 + (i > 4 ? (i - 4) ** 2 * 8 : 0), y: 700 - i * 30 }));
  const bendLeft = bendRight.map((p) => ({ x: 400 - p.x, y: p.y }));
  ok(ringer3SwipeSpin(straight) === 0, "swipe: a straight swipe has no spin");
  ok(ringer3SwipeSpin(bendRight) > 0 && ringer3SwipeSpin(bendLeft) === -ringer3SwipeSpin(bendRight), "swipe: a bend right spins right, the mirror bend the mirror spin");
  ok(Math.abs(ringer3SwipeSpin(Array.from({ length: 9 }, (_, i) => ({ x: 200 + (i > 4 ? (i - 4) ** 2 * 40 : 0), y: 700 - i * 30 })))) === 6, "swipe: a hard bend is full spin (6)");
  const a1 = ringer3SwipeInput(-30, bendRight, 200);
  const a2 = ringer3SwipeInput(-30, bendRight, 200);
  ok(JSON.stringify(a1) === JSON.stringify(a2) && a1 !== null && a1.a === -30, "swipe: the same path makes the same input, at its release");
  const slow = ringer3SwipeInput(0, straight, 800)!;
  const fast = ringer3SwipeInput(0, straight, 150)!;
  ok(fast.c > slow.c && slow.b === 0 && slow.d === 0, "swipe: a faster swipe is more power; straight up is no angle and no spin");
  ok(ringer3SwipeInput(999, straight, 200)!.a === 70 || ringer3SwipeInput(999, straight, 200)!.a < 999, "swipe: the release clamps to the lane");
  ok(ringer3SwipeInput(0, [{ x: 0, y: 700 }, { x: 0, y: 698 }], 100) === null, "swipe: a swipe that barely climbs rolls nothing");
}

/* 6. The art. */
{
  // The pointer and the drawing use the same camera: the lane point under the release line's screen point is that point.
  for (const [w, h] of [[390, 792], [375, 615], [430, 860]] as const) {
    const cam = r3WorldCamera({ width: w, height: h });
    const c2 = r3Camera(w, h - r3BarHeight(h));
    ok(cam === c2, `art: ${w}×${h}: the world camera is the canvas less the controls bar`);
    let worst = 0;
    for (const x of [-90, -40, 0, 40, 90]) {
      const sp = r3Screen(cam, r3Lane(x, 0, AR_BALL_R));
      const back = r3LaneAt(cam, sp.x, sp.y)!;
      worst = Math.max(worst, Math.abs(back.x - x), Math.abs(back.y));
    }
    ok(worst < 0.01, `art: ${w}×${h}: a touch maps back to the lane point drawn there (worst ${worst.toFixed(4)} lane units)`);
  }
  const r2d = readFileSync("src/lib/arcade/ringer3.renderer.ts", "utf8");
  const r3d = readFileSync("src/lib/three/games/ringer3d.ts", "utf8");
  ok(/AR2_POCKET_R \+ AR_BALL_R/.test(r2d) && /AR2_POCKET_R \+ AR_BALL_R/.test(r3d), "art: both views draw each pocket at its catch radius plus the ball's");
  ok(/catchR \+ AR_BALL_R/.test(r2d) && /catchR \+ AR_BALL_R/.test(r3d), "art: both views draw each ring cup's rim at the level's catch radius plus the ball's");
  ok(/SphereGeometry\(AR_BALL_R/.test(r3d) && /AR_BALL_R/.test(r2d), "art: the ball is drawn at its radius");
  ok(AR2_POCKET_R > 0, "art: pockets have a catch radius");
  ok(!/from "three"/.test(r2d) && /from "three"/.test(r3d), "art: three.js only in the 3D view (src/lib/three)");
}

/* 7. The words. */
{
  const help = PUZZLE_INSTRUCTIONS.alleyroll!;
  const how = JSON.stringify(help.how);
  ok(/Swipe up/.test(how) && /a bend in the swipe bends the ball/.test(how) && /gold cup/.test(how) && /Speed lanes/.test(how) && /bounce off the pink cushion/.test(how), "help: the swipe, spin, the gold cup, the speed lanes and banks are named");
  ok(/Ring points/.test(help.score) && !/Called cups|Bank shots|Hot streak/.test(help.score) && /200/.test(help.score), `help: rev 4's one part and 200, no part rev 4 has not: ${help.score}`);
  const intro = INTRO_SCORE.alleyroll ?? "";
  ok(intro.replace("{max}", "200").length <= 90 && /gold cup 24/.test(intro) && /pocket 20/.test(intro), `intro: the score line names the gold cup and the bank pocket with their values within 90 characters (${intro})`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL ringer3-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS ringer3-check: ${checks} checks${FULL ? " (full deal)" : ""}`);
