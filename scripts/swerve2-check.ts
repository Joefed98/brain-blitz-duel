/**
 * swerve2-check: Swerve's comeback (swerveRev 2, 18 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 2").
 *
 *  1. Rooms: rooms deal swerveRev 2 from the proved deal at every level (the level stamped off Normal); before the
 *     comeback's deal pin, the five-lane runner exactly as before (unstamped, no level).
 *  2. Levels: GAME_LEVELS mirrors the race's SVR_LEVELS_8 (swerveRev 8; SVR_LEVELS_7 and SVR_LEVELS on swerveRev 7 and 6); Easy no iron near misses, splits, clusters, canyons or drift; Normal splits
 *     and iron; Hard clusters and canyons; Expert drift and the storm; the near-miss band narrows level by level.
 *  3. The proved deal: dealt seeds at every level reach exactly 200 through the server's grade of the dealt puzzle,
 *     unflagged (a sample of each level; every seed with CHECKS_FULL=1 or --full).
 *  4. The sim: deterministic, the field from the seed alone, a tampered claim flagged and changing nothing, an
 *     untouched round 0, every input inside the sim's input range.
 *  5. The art (CLAUDE.md rule 3): the rocks and the ship are drawn at the sim's radii, within 2 px at the ship's plane
 *     (the nearest a rock is ever drawn while it can still touch the ship), in both views.
 *  6. The words: help, the intro line and the keys name the comeback, not the lanes.
 *
 * swerveRev 3 (19 Dec 2026, Joe's review of PR 765, the busy field): rooms deal rev 3 from its own proved deal; rev 3's
 * field is rev 2's waves with smaller rocks and many more decoys (mostly teal); rev 2's deal still proves 200 on rev 2's
 * field, which the sim deals unchanged for rev 2 rounds.
 */
import { SWERVE_REV_LEVELS } from "../src/lib/arcade/swerveRace";
import { SVR_LEVELS_8 } from "../src/lib/arcade/swerveRaceLevels";
import { readFileSync } from "node:fs";

import "../src/lib/duel/wordfallDict.server";
import {
  SV_BOX_X, SV_BOX_Y, SV_IRON, SV_LEVELS, SV_LEVEL_NAMES, SV_ROLE_CLUSTER, SV_ROLE_DECOY, SV_ROLE_DRIFT, SV_ROLE_WALL, SV_RUN_TICKS,
  SV_SHIP_R, SV_WALL_R, SWERVE_REV_COMEBACK, SWERVE_REV_FIELD, SWERVE_REV_AUTO, svField, SV_BIG_R, SV_IRON_R, SV_SMALL_R, svInit, svSetup, swerveGame2, type SvLevel,
} from "../src/lib/arcade/swerve2";
import { svCamera, svPx, svScene } from "../src/lib/arcade/swerveLayout";
import { SV_OUTLINE_MIN, SV_SHIP_TIP_X, SV_SHIP_TIP_Y, svBarHeight } from "../src/lib/arcade/swerve2.renderer";
import { encodeSwerve2Run, replaySwerve2Run } from "../src/lib/duel/swerve2";
import { generateSwerve, pinSwervePreComeback, pinSwervePreLance } from "../src/lib/duel/arcade.server";
import { SWERVE_V2_DEAL, swerveDealSeedV2 } from "../src/lib/duel/swerveDealV2.server";
import { SWERVE_V3_DEAL, swerveDealSeedV3 } from "../src/lib/duel/swerveDealV3.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { DESKTOP_KEYS } from "../src/lib/desktopKeys";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { swerve2OracleRun } from "./swerve2-oracle";
import { swerve2ProofRun } from "./swerve2-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}

/* 1. Rooms (as before swerveRev 4: scripts/swerve4-check.ts proves what rooms deal now). */
{
  pinSwervePreLance(true);
  for (const level of SV_LEVEL_NAMES) {
    const p = generateSwerve(level === "normal" ? undefined : level) as { swerveRev?: number; level?: string; seed: number };
    ok(p.swerveRev === SWERVE_REV_FIELD && (level === "normal" ? p.level === undefined : p.level === level), `rooms: ${level} deals swerveRev 3${level === "normal" ? " (no level stamp)" : ` stamped ${level}`}`);
    ok(SWERVE_V3_DEAL[level].includes(p.seed), `rooms: ${level}'s seed comes from rev 3's proved deal`);
  }
  ok(swerveDealSeedV3("hard", 12345) === swerveDealSeedV3("hard", 12345), "rooms: the deal's seed is the room seed's, the same for every player");
  ok(swerveDealSeedV2("hard", 12345) === swerveDealSeedV2("hard", 12345), "rooms: rev 2's deal (kept for its rounds) is the room seed's too");
  pinSwervePreComeback(true);
  const before = generateSwerve("hard") as { swerveRev?: number; level?: string };
  pinSwervePreComeback(false);
  ok(before.swerveRev === undefined && before.level === undefined, "rooms: before the comeback's pin, the five-lane runner exactly as before (unstamped, no level)");
  pinSwervePreLance(false);
  ok(LIVE_BANDS.swerve?.rev === SWERVE_REV_LEVELS && LIVE_BANDS.swerve?.std?.rev === SWERVE_REV_LEVELS, "LIVE_BANDS carries the dealt stamp (swerveRev 8, levels that really differ; 7, the race made readable, and 6 before it) and its spec");
  const kept = SV_LEVEL_NAMES.map((l) => SWERVE_V2_DEAL[l].length);
  ok(kept.every((n) => n >= 250), `the proved deal keeps at least 250 of the 260 candidates at every level (${kept.join(" / ")})`);
  const kept3 = SV_LEVEL_NAMES.map((l) => SWERVE_V3_DEAL[l].length);
  ok(kept3.every((n) => n >= 250), `rev 3's proved deal keeps at least 250 of the 260 candidates at every level (${kept3.join(" / ")})`);
}

/* 2. Levels. */
{
  const mirror = GAME_LEVELS["swerve"]?.levels as Record<string, { settings: unknown }> | undefined;
  for (const level of ["easy", "hard", "expert"] as const)
    ok(JSON.stringify(mirror?.[level]?.settings) === JSON.stringify(SVR_LEVELS_8[level]), `levels: GAME_LEVELS mirrors the race's SVR_LEVELS_8.${level}`);
  const sample = (level: SvLevel) => Array.from({ length: 30 }, (_, s) => svSetup(s * 7919 + 3, level));
  const has = (level: SvLevel, role: number) => sample(level).every((st) => st.rocks.some((k) => k.role === role));
  const none = (level: SvLevel, role: number) => sample(level).every((st) => st.rocks.every((k) => k.role !== role));
  ok(none("easy", SV_ROLE_CLUSTER) && none("easy", SV_ROLE_WALL) && none("easy", SV_ROLE_DRIFT), "levels: Easy has no clusters, canyons or drift");
  ok(none("normal", SV_ROLE_CLUSTER) && none("normal", SV_ROLE_WALL) && none("normal", SV_ROLE_DRIFT), "levels: Normal has no clusters, canyons or drift");
  ok(has("hard", SV_ROLE_CLUSTER) && has("hard", SV_ROLE_WALL) && none("hard", SV_ROLE_DRIFT), "levels: Hard deals turning clusters and iron canyons, no drift");
  ok(has("expert", SV_ROLE_CLUSTER) && has("expert", SV_ROLE_DRIFT) && sample("expert").every((st) => st.waves.some((w) => w.storm)), "levels: Expert deals clusters, drifting rocks and the storm");
  ok(sample("hard").every((st) => st.waves.some((w) => w.canyon) && st.waves.every((w) => !w.storm)), "levels: Hard's canyons are tagged on their waves, no storm");
  const irons = (level: SvLevel) => sample(level).reduce((n, st) => n + st.rocks.filter((k) => k.kind === SV_IRON).length, 0);
  ok(irons("easy") < irons("normal"), `levels: Easy deals fewer iron rocks than Normal (${irons("easy")} < ${irons("normal")})`);
  ok(SV_LEVELS.easy.lock && !SV_LEVELS.normal.lock && !SV_LEVELS.easy.split && SV_LEVELS.normal.split, "levels: Easy locks on and does not split; Normal splits and does not lock");
  ok(SV_LEVELS.easy.band > SV_LEVELS.normal.band && SV_LEVELS.normal.band > SV_LEVELS.hard.band && SV_LEVELS.hard.band > SV_LEVELS.expert.band, "levels: the near-miss band narrows level by level");
  ok(sample("normal").every((st) => st.rocks.every((k) => Math.abs(k.x) / 256 <= SV_BOX_X + 200 && Math.abs(k.y) / 256 <= SV_BOX_Y + 200)), "levels: every rock is dealt round the flying box");
  // swerveRev 3's busy field.
  const sample3 = (level: SvLevel) => Array.from({ length: 30 }, (_, s) => svSetup(s * 7919 + 3, level, SWERVE_REV_FIELD));
  for (const level of SV_LEVEL_NAMES) {
    const n2 = sample(level).reduce((n, st) => n + st.rocks.length, 0);
    const n3 = sample3(level).reduce((n, st) => n + st.rocks.length, 0);
    ok(n3 >= 2 * n2, `rev 3: ${level} deals at least twice rev 2's rocks (${n3} vs ${n2})`);
    const perSee = n3 / 30 / (3600 / 120);
    ok(perSee >= 15, `rev 3: ${level} holds at least 15 rocks in two seconds of field on average (${perSee.toFixed(1)})`);
    const st3 = sample3(level);
    const decoys = st3.flatMap((st) => st.rocks.filter((k) => k.role === SV_ROLE_DECOY));
    const iron = decoys.filter((k) => k.kind === SV_IRON).length;
    ok(iron * 3 < decoys.length, `rev 3: ${level}'s decoys are mostly teal (${iron} iron of ${decoys.length})`);
    ok(st3.every((st) => st.rocks.every((k) => k.r <= svField(SWERVE_REV_FIELD).wall)), `rev 3: ${level}'s rocks are no bigger than its walls (${svField(SWERVE_REV_FIELD).wall} u)`);
    ok(sample3(level).every((st, i) => JSON.stringify(st.waves) === JSON.stringify(sample(level)[i]!.waves)), `rev 3: ${level}'s waves and line are rev 2's`);
  }
  const F2 = svField(SWERVE_REV_COMEBACK);
  const F3 = svField(SWERVE_REV_FIELD);
  ok(F3.big < F2.big && F3.small < F2.small && F3.iron < F2.iron && F3.wall < F2.wall, "rev 3: every rock kind is smaller than rev 2's");
  ok(F2.big === SV_BIG_R && F2.small === SV_SMALL_R && F2.iron === SV_IRON_R && F2.wall === SV_WALL_R, "rev 2: its field keeps the comeback's radii");
  ok(JSON.stringify(svSetup(77, "hard")) === JSON.stringify(svSetup(77, "hard", SWERVE_REV_COMEBACK)) && svInit(77, "hard").rev === SWERVE_REV_COMEBACK, "rev 2: a round with no rev passed is rev 2's, as before");
}

/* 3. The proved deal. */
{
  for (const level of SV_LEVEL_NAMES) {
    const seeds = FULL ? SWERVE_V2_DEAL[level] : SWERVE_V2_DEAL[level].filter((_, i) => i % 52 === 0);
    let at200 = 0;
    for (const seed of seeds) {
      const r = swerve2ProofRun(level, seed);
      if (r.score === 200 && !r.flagged) at200 += 1;
    }
    ok(at200 === seeds.length, `deal: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  }
  for (const level of SV_LEVEL_NAMES) {
    const seeds = FULL ? SWERVE_V3_DEAL[level] : SWERVE_V3_DEAL[level].filter((_, i) => i % 26 === 0);
    let at200 = 0;
    for (const seed of seeds) {
      const r = swerve2ProofRun(level, seed, SWERVE_REV_FIELD);
      if (r.score === 200 && !r.flagged) at200 += 1;
    }
    ok(at200 === seeds.length, `deal: rev 3: ${level}: ${at200} of ${seeds.length} dealt seeds reach 200 through the server's grade, unflagged`);
  }
}

/* 4. The sim. */
{
  const seed = SWERVE_V2_DEAL.normal[3]!;
  const a = swerve2OracleRun(seed, "normal");
  const b = swerve2OracleRun(seed, "normal");
  ok(a.score === 200 && JSON.stringify(a.state) === JSON.stringify(b.state), "sim: the oracle's run is deterministic and scores 200");
  ok(JSON.stringify(svSetup(seed, "expert")) === JSON.stringify(svSetup(seed, "expert")), "sim: the field comes from the seed alone");
  ok(JSON.stringify(svSetup(seed, "normal")) !== JSON.stringify(svSetup(seed + 1, "normal")), "sim: another seed deals another field");
  const raw = encodeSwerve2Run({ seed, claimedScore: 7, events: a.events, endTick: 0, checkpoints: [] });
  ok(replaySwerve2Run(seed, raw, "normal").score === 200, "sim: a tampered claimed score changes nothing");
  ok(replaySwerve2Run(seed, raw, "normal").flagged, "sim: a tampered claimed score is flagged");
  const g = swerveGame2("normal");
  ok(g.score(svInit(5, "normal")) === 0, "sim: an untouched round scores 0");
  let idle = g.init(5);
  while (!g.isOver(idle) && idle.tick < g.runTicks) idle = g.step(idle, null);
  ok(g.score(idle) === 0, "sim: a round left alone scores 0");
  ok(a.events.every((e) => e.k === 1 && Math.abs(e.a) <= SV_BOX_X && Math.abs(e.b) <= SV_BOX_Y && (e.c === 0 || e.c === 1)), "sim: the oracle's inputs are all inside the sim's input range");
  ok(g.runTicks === SV_RUN_TICKS && SV_RUN_TICKS === 3600, "sim: a 60 s run");
}

/* 5. The art. */
{
  const r2d = readFileSync("src/lib/arcade/swerve2.renderer.ts", "utf8");
  const r3d = readFileSync("src/lib/three/games/swerve3d.ts", "utf8");
  const mesh3d = 2 / (1 + 0.9922);
  for (const [w, h] of [[390, 792], [375, 667], [430, 932]] as const) {
    const cam = svCamera(w, h - svBarHeight(h), 0, 0);
    const pxU = svPx(cam, svScene(0, 0, 0), 1);
    for (const [name, r] of [["big", SV_BIG_R], ["small", SV_SMALL_R], ["iron", SV_IRON_R], ["wall", SV_WALL_R], ["rev 3 big", svField(SWERVE_REV_FIELD).big], ["rev 3 small", svField(SWERVE_REV_FIELD).small], ["rev 3 iron", svField(SWERVE_REV_FIELD).iron + svField(SWERVE_REV_FIELD).ironSpread - 1], ["rev 3 wall", svField(SWERVE_REV_FIELD).wall]] as const) {
      ok(r * (1 - SV_OUTLINE_MIN) * pxU <= 2, `art: ${w}×${h}: 2D ${name} rock's outline within 2 px of its ${r} u radius at the ship (${(r * (1 - SV_OUTLINE_MIN) * pxU).toFixed(2)} px)`);
      ok(r * (mesh3d - 1) * pxU <= 2 && r * (1 - 0.9922 * mesh3d) * pxU <= 2, `art: ${w}×${h}: 3D ${name} rock's facets within 2 px of its ${r} u radius at the ship`);
    }
    const tip = Math.hypot(SV_SHIP_TIP_X, SV_SHIP_TIP_Y);
    ok(tip <= SV_SHIP_R && (SV_SHIP_R - tip) * pxU <= 2, `art: ${w}×${h}: the 2D ship's wing tips within 2 px of SV_SHIP_R (${((SV_SHIP_R - tip) * pxU).toFixed(2)} px inside)`);
    const tip3 = Math.hypot(9.55, 1.6) + 0.3;
    ok(Math.abs(SV_SHIP_R - tip3) * pxU <= 2, `art: ${w}×${h}: the 3D ship's bevelled wing tips within 2 px of SV_SHIP_R`);
  }
  ok(/IcosahedronGeometry\(SV_ROCK_MESH_R, 5\)/.test(r3d) && /SV_ROCK_MESH_R = 2 \/ \(1 \+ 0\.9922\)/.test(r3d) && /m\.scale\.set\(r, r, r \* SV_Z_SCALE\)/.test(r3d), "art: the 3D rock is the detail-5 icosphere at the sim's radius");
  ok(/lineTo\(9\.55, -1\.6\)/.test(r3d) && /bevelSize: 0\.3/.test(r3d), "art: the 3D ship's wing tips are the ones measured");
  ok(/svPx\(cam, p, seen\.rock\.r\)/.test(r2d) && /svScene\(seen\.x, seen\.y, seen\.ahead\)/.test(r2d), "art: the 2D view draws each rock at its sim radius and position");
  ok(/SV_OUTLINE_MIN \+ h01\(id, 60 \+ i\) \* \(1 - SV_OUTLINE_MIN\)/.test(r2d), "art: the 2D outline swings between SV_OUTLINE_MIN and 1 of the radius");
  ok(!/from "three"/.test(r2d) && /from "three"/.test(r3d), "art: three.js only in the 3D view (src/lib/three)");
}

/* 6. The words. */
{
  const help = PUZZLE_INSTRUCTIONS.swerve!;
  const how = JSON.stringify(help.how);
  ok(/Left thumb/.test(how) && /Right thumb/.test(how) && /flip and burn/.test(how) && /Roll/.test(how) && /Levels/.test(how) && !/coin|lane|gun|Lance|shard/i.test(how), "help: the two thumbs, the flip and burn, the roll and the levels are named; nothing of the lanes or the rock field");
  ok(help.goal.length <= 34 && help.how.filter((h) => !h.helpOnly).length <= 3, `help: the goal fits (${help.goal.length} characters) and three lines show before play`);
  ok(/Course/.test(help.score) && /150/.test(help.score) && /Time/.test(help.score) && /50/.test(help.score) && /200/.test(help.score), `help: the parts and 200: ${help.score}`);
  const intro = INTRO_SCORE.swerve ?? "";
  ok(intro.replace("{max}", "200").length <= 90 && /course/i.test(intro) && /150/.test(intro) && /clock/.test(intro) && !/coin|shard|Lance/.test(intro), `intro: the score line names the course, its 150 and the clock within 90 characters (${intro})`);
  ok(JSON.stringify(DESKTOP_KEYS.swerve) === JSON.stringify([["← → ↑ ↓", "point the nose"], ["Hold Space", "engine; let go to drift"], ["A / D", "roll"], ["W", "flip"], ["S", "boost"]]), "keys: the arrows point the nose, Space is the engine, A and D roll, W flips, S boosts");
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL swerve2-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS swerve2-check: ${checks} checks${FULL ? " (full deal)" : ""}`);
