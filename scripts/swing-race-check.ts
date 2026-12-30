/**
 * swing-race-check: Grappler on swingRev 21, the race through the jungle (22 Dec 2026; docs/gameplay/games/swing.md,
 * docs/arcade-standard/swing.md "swingRev 21"). The older stamps keep their own checks.
 *
 *  1. Rooms deal rev 21 from its proved deal; the deal pin deals rev 20 as before; the levels, the help and the display copy.
 *  2. The proved deal: exactly 200 through the server's grade at a thumb's pace with no fall, unflagged; every vine has a way
 *     on from a standstill; every straight flight past a safe vine saves time (a sample; every seed with CHECKS_FULL=1 or --full).
 *  3. The course: fewer vines, uneven gaps, every challenge of the level, blocks clear of the vines and platforms.
 *  4. The swing: momentum carries through a catch, the release moment and the vine's length change the arc.
 *  5. The catch: the nearest vine ahead, the early and the late press of a shortcut, a press a little early still catches.
 *  6. Falls: back on the last vine, the platform section's start, the same after a catch; protection; nobody out; a missed
 *     vine never blocks the way; the same release over and over never clears a course.
 *  7. The end: the line, the last platform, a flight in the air at the buzzer.
 *  8. The camera: never a jump, through catches, landings and falls.
 *  9. Scoring: 150 + 50, unfinished under 150, nothing for the streak, and the time left is the verified finish time.
 * 10. The replay is deterministic and tamper-proof, and the state stays in whole numbers.
 * 11. The picture: rocks, trunks, platforms and the hero on the sim's own edges; the run picture; the strip's reading.
 */
import { withDealOptions } from "../src/lib/duel/dealEra";
import { createCanvas } from "@napi-rs/canvas";
import { swingCheckpoint, SWING_LEDGE_THICK } from "../src/lib/arcade/swing";
import {
  isSwingRaceState, raceBlocked, raceCatch, raceLetGo, raceMove, raceReel, raceRingAt, raceTarget, SR, SWING_FLOW_LEVELS, SWING_RACE_KINDS, SWING_RACE_LEVELS, SWING_RACE_OF, SWING_RACE_STD_SPEC, SWING_REV_RACE, SWING_V21_INTRO_SEED, swingRaceGames,
  swingRaceInit, swingRaceScore, swingRaceShare, swingRaceStdParts, swingRaceStep, type SwingRaceState,
} from "../src/lib/arcade/swingRace";
import { generateSwing, pinSwingPreRace } from "../src/lib/duel/arcade.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { decodeSwingRun, replaySwingRun } from "../src/lib/duel/swing";
import { SWING_V21_DEAL } from "../src/lib/duel/swingDealV21.server";
import { SWING_V22_DEAL } from "../src/lib/duel/swingDealV22.server";
import { traceSwingRun } from "../src/lib/duel/swingRunTrace";
import { SWING_TIME_MS } from "../src/lib/duel/types";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { SWING_NORMAL } from "../src/lib/levels/pictures/retro-action/swing";
import { COURSE_GHOSTS } from "../src/lib/live/courseGhosts";
import { ACTION_LEVELS } from "./action-gameplay-lib";
import { fromRest, press, release, restHold, shortcutSaves, swingRacePlan } from "./swing-race-oracle";
import { restProved, SHORTCUT_SAVES, SWING_RACE_SPARE, swingRaceProof } from "./swing-race-deal";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const FP = 256;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks += 1;
  if (!cond) failures.push(label);
}
const wait = (s: SwingRaceState, n: number): SwingRaceState => {
  for (let i = 0; i < n; i++) s = swingRaceStep(s, null);
  return s;
};
const until = (s: SwingRaceState, f: (s: SwingRaceState) => boolean): SwingRaceState => {
  while (!f(s) && !s.ended) s = swingRaceStep(s, null);
  return s;
};
const down = (s: SwingRaceState) => swingRaceStep(s, press(s.tick + 1));
const lift = (s: SwingRaceState) => swingRaceStep(s, release(s.tick + 1));
const inAir = (s: SwingRaceState) => s.rope < 0 && (s.ledgeOn ?? -1) < 0 && !(s.respawn ?? 0);
/** A bare course: the vines given (px), a platform far behind and one far off, no blocks, no pterodactyl near. */
const bare = (rings: readonly (readonly [number, number])[], over: Partial<SwingRaceState> = {}, race: Partial<SwingRaceState["race"]> = {}): SwingRaceState => {
  const s = swingRaceInit(1, "normal");
  return {
    ...s, acted: 1, anchors: rings.map(([x, y]) => ({ x: x * FP, y: y * FP })), sliders: [], ledges: [{ ...s.ledges![0]!, x: -4000 * FP }, { ...s.ledges![0]!, x: 60000 * FP }], ...over,
    race: { ...s.race, blocks: [], low: [], from: rings.map(() => -1), kinds: rings.map(() => ""), finishX: 59000 * FP, ...race },
  };
};
/** Hanging still on vine `i` of a state. */
const hung = (s: SwingRaceState, i: number): SwingRaceState => {
  const { b } = restHold(s, i, s.tick);
  return { ...s, ...b, ledgeOn: -1, bestHook: i, camX: b.x - 160 * FP, race: { ...s.race, home: { ring: i, ledge: -1 }, best: s.anchors[i]!.x, camTo: b.x - 160 * FP } };
};

/* 1. Rooms, levels, help. */
ok(SWING_REV_RACE === 21, "stamp: the race is swingRev 21");
for (const level of ACTION_LEVELS) {
  const p = withDealOptions({ pins: ["actionPreFeel"] }, () => generateSwing(level === "normal" ? undefined : level));
  ok(p.swingRev === 22 && SWING_V22_DEAL[level].includes(p.seed), `rooms: ${level} with actionPreFeel pinned, deals swingRev 22 from its proved deal`);
  ok(SWING_V21_DEAL[level].length >= 100 && new Set(SWING_V21_DEAL[level]).size === SWING_V21_DEAL[level].length, `deal: ${level} keeps at least 100 different seeds (${SWING_V21_DEAL[level].length})`);
  const cfg = SWING_FLOW_LEVELS[level];
  const shown = gameLevelSettings<Record<string, unknown>>("swing", level) ?? { ...SWING_NORMAL, reachPx: 155, movingVines: 3, narrowPx: 80, targetS: 55 };
  const chase = cfg.chase === 0 ? "none" : cfg.chaseFrom === 0 ? "first vine" : cfg.chaseFrom === 750 ? "last quarter" : "?";
  ok(shown["reachPx"] === cfg.reach && shown["movingVines"] === cfg.kinds.moving && shown["narrowPx"] === 2 * cfg.narrow && shown["targetS"] === cfg.target / 60 && shown["chase"] === chase && shown["chasePx100"] === Math.round((cfg.chase * 100) / FP), `levels: ${level}: gameLevels.ts mirrors SWING_FLOW_LEVELS`);
}
ok(SWING_V21_INTRO_SEED === SWING_V21_DEAL.normal[0], "intro: the still's course is the first of Normal's deal");
pinSwingPreRace(true);
ok(generateSwing().swingRev === 20, "rooms: with swingPreRace pinned, swingRev 20 is dealt");
pinSwingPreRace(false);
{
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.swing);
  ok(!/overcharge|gate|\bpar\b|stretch|dark/i.test(help), "help: no gates, pars, stretches, darkness or Overcharge");
  for (const word of ["Swipe up or down", "Long crossings", "Rocks and fallen trunks", "Shortcuts", "Moving vines", "Platforms", "pterodactyl", "90 seconds", "over the line"]) ok(help.includes(word), `help: says "${word}"`);
  const { goal, how, score } = PUZZLE_INSTRUCTIONS.swing!;
  const intro = how.filter((h) => !h.helpOnly);
  ok(goal.length <= 34 && intro.length === 3 && intro.every((h) => `${h.action} ${h.detail}`.length <= 46), "help: the intro's goal and three lines fit");
  ok(score.includes("up to 150") && score.includes("up to 50") && score.endsWith("Total 200."), `help: the score's two parts and the total: ${score}`);
  ok(INTRO_SCORE.swing.length <= 90 && /150 over the line/.test(INTRO_SCORE.swing) && /up to 50/.test(INTRO_SCORE.swing), `help: the intro's score line: ${INTRO_SCORE.swing}`);
}

/* 2. The proved deal. */
for (const level of ACTION_LEVELS) {
  const seeds = SWING_V21_DEAL[level].filter((_, i) => FULL || i % 40 === 0);
  let good = 0, rest = 0, saves = 0, least = SR.runTicks;
  for (const seed of seeds) {
    const s = swingRaceInit(seed, level);
    const plan = swingRacePlan(s);
    const r = swingRaceProof(seed, level, plan.events);
    const gaps = plan.events.every((e, i) => i === 0 || e.t - plan.events[i - 1]!.t >= 8);
    if (r.score === 200 && !r.flagged && r.extra["finishTick"] === plan.finish && r.extra["restarts"] === 0 && gaps) good++;
    if (restProved(s)) rest++;
    if (s.race.low.length === SWING_RACE_LEVELS[level].kinds.shortcut && s.race.low.every((i) => shortcutSaves(s, i) >= SHORTCUT_SAVES)) saves++;
    least = Math.min(least, SWING_RACE_LEVELS[level].target - (plan.finish ?? SR.runTicks));
  }
  ok(good === seeds.length, `deal: ${level}: ${good} of ${seeds.length} dealt seeds reach 200 through the server's grade with no fall, inputs never under 8 ticks apart`);
  ok(least >= SWING_RACE_SPARE, `deal: ${level}: ${SWING_RACE_SPARE} ticks or more to spare on the target (${least})`);
  ok(rest === seeds.length, `deal: ${level}: every vine has a way on from a standstill (${rest} of ${seeds.length})`);
  ok(saves === seeds.length, `deal: ${level}: every straight flight past a safe vine saves ${SHORTCUT_SAVES} ticks or more (${saves} of ${seeds.length})`);
}

/* 3. The course. */
for (const level of ACTION_LEVELS) {
  const cfg = SWING_RACE_LEVELS[level];
  let shape = true, clear = true, alike = 0, most = 0;
  for (const seed of SWING_V21_DEAL[level].slice(0, 40)) {
    const s = swingRaceInit(seed, level);
    ok(JSON.stringify(s) === JSON.stringify(swingRaceInit(seed, level)), `course: ${level}: the same from the same seed`);
    const kinds = new Set(s.race.kinds);
    shape &&= SWING_RACE_KINDS.every((k) => cfg.kinds[k] === 0 || kinds.has(k)) && (s.sliders ?? []).length === cfg.kinds.moving && s.anchors.every((a, i) => i === 0 || a.x > s.anchors[i - 1]!.x);
    clear &&= s.anchors.every((a) => !raceBlocked(s.race.blocks, a.x, a.y)) && s.ledges!.every((l) => !raceBlocked(s.race.blocks, l.x, l.top - SR.body));
  }
  // Alike: within 10 px of the gap before, across and up.
  for (const seed of SWING_V21_DEAL[level]) {
    const { anchors } = swingRaceInit(seed, level);
    const gaps = anchors.slice(1).map((a, i) => [a.x - anchors[i]!.x, a.y - anchors[i]!.y] as const);
    let row = 1;
    gaps.forEach((g, i) => (alike = Math.max(alike, (row = i > 0 && Math.abs(g[0] - gaps[i - 1]![0]) <= 10 * FP && Math.abs(g[1] - gaps[i - 1]![1]) <= 10 * FP ? row + 1 : 1))));
    most = Math.max(most, anchors.length);
  }
  ok(shape, `course: ${level}: every challenge of the level is on every course, the vines in order`);
  ok(clear, `course: ${level}: no vine or platform inside a rock or a trunk`);
  ok(alike <= 4 && most <= 70, `course: ${level}: at most ${most} vines, never more than ${alike} gaps alike in a row`);
}
ok(SWING_RACE_LEVELS.easy.chase === 0 && SWING_RACE_LEVELS.normal.chaseFrom === 750 && SWING_RACE_LEVELS.hard.chaseFrom === 0 && SWING_RACE_LEVELS.expert.chase > SWING_RACE_LEVELS.hard.chase, "levels: no pterodactyl on Easy, the last quarter on Normal, all the way on Hard, faster on Expert");
ok(ACTION_LEVELS.every((l, i) => i === 0 || (SWING_RACE_LEVELS[l].narrow < SWING_RACE_LEVELS[ACTION_LEVELS[i - 1]!].narrow && SWING_RACE_LEVELS[l].reach < SWING_RACE_LEVELS[ACTION_LEVELS[i - 1]!].reach)), "levels: a shorter reach and a narrower landing each level");

/* 4. The swing. */
{
  const at = (vx: number) => {
    const b = { ...hung(bare([[700, 300]]), 0), x: 700 * FP, y: 410 * FP, vx: vx * FP, vy: 0, rope: -1 };
    raceCatch(b, 0, 700 * FP, 300 * FP);
    raceLetGo(b);
    return b.vx / FP;
  };
  ok(Math.abs(at(6) - 6) < 0.2 && Math.abs(at(3) - 3) < 0.2, `swing: the speed at the bottom carries through a catch and a release (${at(6).toFixed(2)} of 6 px a tick)`);
  const s0 = hung(bare([[700, 400]]), 0);
  const swung = (n: number, reel?: boolean) => {
    const b = { ...s0 };
    for (let i = 0; i < n; i++) {
      if (reel !== undefined && i === 4) raceReel(b, reel);
      raceMove(b, 700 * FP, 400 * FP);
    }
    return b;
  };
  const far = (n: number) => {
    const b = swung(n);
    raceLetGo(b);
    let top = b.y;
    let t = 0;
    while (b.y < 700 * FP && t++ < 200) {
      raceMove(b, 0, 0);
      top = Math.min(top, b.y);
    }
    return { x: b.x / FP, top: top / FP };
  };
  let bottom = 1;
  while (swung(bottom).x < 700 * FP) bottom++;
  const early = far(bottom), late = far(bottom + 14);
  ok(late.top < early.top - 20, `swing: late on the way up flies higher than early (${early.top.toFixed(0)} against ${late.top.toFixed(0)} px)`);
  let widest = 0;
  for (let n = bottom; n < bottom + 40; n++) widest = Math.max(widest, far(n).x);
  ok(widest > early.x + 20, "swing: the moment of release changes the distance");
  const period = (reel?: boolean) => {
    let n = 1;
    while (swung(n, reel).om >= 0 && n < 400) n++;
    return n;
  };
  ok(period(true) < period() && period(false) > period(), `swing: a shorter vine swings quicker and a longer one slower (${period(true)}, ${period()}, ${period(false)} ticks)`);
  ok(swung(60, true).len < s0.len && swung(60, false).len > s0.len, "swing: a swipe shortens or lengthens the vine");
  // From a small swing (a twentieth of a turn).
  const b = { ...s0, th: Math.trunc((65536 * 16 * 19) / 20) };
  const peaks: number[] = [];
  for (let i = 0; i < 600; i++) {
    const was = b.om;
    raceMove(b, 700 * FP, 400 * FP);
    if (was > 0 && b.om <= 0) peaks.push(b.x - 700 * FP);
  }
  ok(peaks.length > 2 && peaks[1]! > peaks[0]!, "swing: swinging back and forth builds momentum");
}

/* 5. The catch. */
{
  const s = bare([[640, 300], [760, 300], [900, 420]]);
  const y = 380 * FP;
  ok(raceTarget(s, 700 * FP, y, 0) === 1, "catch: the nearest vine ahead, though one behind is as near");
  ok(raceTarget(s, 770 * FP, y, 0) === 1 && raceTarget({ ...s, anchors: s.anchors.slice(0, 2) }, 800 * FP, y, 0) === 1, "catch: the nearest behind when nothing ahead is in reach");
  ok(raceTarget(s, 1200 * FP, y, 0) === -1, "catch: nothing out of reach");
  // A dealt shortcut: early takes the safe vine, past it the far one.
  const seed = SWING_V21_DEAL.normal[0]!;
  const c = swingRaceInit(seed, "normal");
  const low = c.race.low[0]!;
  const safe = c.anchors[low]!, next = c.anchors[low + 1]!;
  ok(raceTarget(c, safe.x - 20 * FP, safe.y - 60 * FP, 0) === low, "catch: before the safe vine a press takes it");
  ok(raceTarget(c, safe.x + 20 * FP, safe.y - 60 * FP, 0) === low + 1 && next.x > safe.x, "catch: past it the same press takes the far one");
  // A press a few ticks before the vine is in reach.
  const reach = SWING_RACE_LEVELS.normal.reach;
  const flying = (gap: number) => ({ ...bare([[900, 300]]), x: (900 - reach - gap) * FP, y: 300 * FP, vx: 6 * FP, vy: 0, rope: -1, ledgeOn: -1 }) as SwingRaceState;
  ok(wait(down(flying(24)), SR.buffer).rope === 0, "catch: a press a little early still catches");
  ok(until(down(flying(120)), (q) => q.tick > 40).rope === -1, "catch: a press far too early catches nothing");
  ok(wait(lift(down(flying(24))), SR.buffer).rope === -1, "catch: letting go cancels it");
  // A moving vine stops where it is caught.
  const slider = { i: 0, x: 900 * FP, amp: 40 * FP, period: 200, off: 0 };
  const m = { ...flying(-60), sliders: [slider], tick: 30 } as SwingRaceState;
  const held = down(m);
  ok(held.rope === 0 && held.anchors[0]!.x === raceRingAt(m, 0, 30).x && wait(held, 60).anchors[0]!.x === held.anchors[0]!.x, "catch: a moving vine stops where it is caught");
  ok(raceRingAt(m, 0, 30).x !== raceRingAt(m, 0, 60).x, "catch: until then it runs along its rail");
}

/* 6. Falls. */
{
  const s = hung(bare([[700, 400], [1400, 400]]), 0);
  const fell = until(lift(s), (q) => (q.respawn ?? 0) > 0);
  ok(fell.rope === 0 && fell.race.why === 1 && fell.restarts === 1 && fell.ended === 0, "fall: the river puts him back on the last vine he held");
  ok(wait(fell, SR.hold).respawn === 0 && fell.race.safeTo - fell.tick === SR.safe && fell.tick > s.tick, "fall: a short hold and a moment's protection, the clock running");
  ok(fell.race.best === s.race.best && fell.streak === 0, "fall: the furthest point is kept, only the streak goes");
  const rock = { x0: 780 * FP, x1: 820 * FP, y0: 380 * FP, y1: SR.worldH * FP };
  const hit = until({ ...lift({ ...s, race: { ...s.race, blocks: [rock] } }), vx: 7 * FP } as SwingRaceState, (q) => (q.respawn ?? 0) > 0);
  ok(hit.race.why === 2 && hit.rope === 0, "fall: a rock puts him back the same way");
  // A platform section: back to the platform it set off from, from any of its vines.
  const seed = SWING_V21_DEAL.normal[0]!;
  const c = swingRaceInit(seed, "normal");
  const ring = c.race.from.findIndex((f) => f > 0);
  const from = c.race.from[ring]!;
  const onIt = { ...hung({ ...c, acted: 1 }, ring), race: { ...c.race, home: { ring: -1, ledge: from }, best: c.anchors[ring]!.x } } as SwingRaceState;
  const missed = until(lift(onIt), (q) => (q.respawn ?? 0) > 0);
  ok(missed.ledgeOn === from && missed.x === c.ledges![from]!.x, "fall: a platform section goes back to its start");
  // The pterodactyl: the same rule, and it waits.
  const near = { ...s, chaseX: s.x - 60 * FP, chaseY: s.y } as SwingRaceState;
  const got = until(near, (q) => (q.caught ?? 0) > 0);
  ok(got.rope === 0 && got.race.why === 3 && got.caught === 1 && got.race.falls === 0 && got.ended === 0, "chase: a catch goes back to the last vine");
  const freed = until(got, (q) => q.tick >= q.race.safeTo - 1);
  ok(freed.chaseX === got.chaseX && freed.x - freed.chaseX! >= SR.chaseBack - 120 * FP, "chase: it falls back and waits until the protection is over");
  ok(wait({ ...s, chaseX: 0 } as SwingRaceState, 60).chaseX === 0, "chase: Normal has none before the last quarter");
  // Off the vine it is hanging from, every fall leaves a way on: the deal's proof, here through the real step.
  for (const level of ACTION_LEVELS) {
    const q = swingRaceInit(SWING_V21_DEAL[level][2]!, level);
    let on = 0;
    const rings = [3, 9, 17, 25, 33].filter((i) => i < q.anchors.length && q.race.from[i]! < 0);
    for (const i of rings) {
      const o = fromRest(q, i)!;
      let r = hung({ ...q, acted: 1 }, i);
      const at = new Map(o.events.map((e) => [e.t, e]));
      while (r.tick < o.tick) r = swingRaceStep(r, at.get(r.tick + 1) ?? null);
      if (r.rope === o.to || r.ledgeOn === o.to || r.ended) on++;
    }
    ok(on === rings.length, `fall: ${level}: hold and let go once is enough to go on from a standstill (${on} of ${rings.length} vines)`);
  }
  // A vine flown past is never needed again.
  const three = hung(bare([[700, 400], [860, 480], [1010, 400]]), 0);
  const past = { ...three, x: 990 * FP, y: 470 * FP, vx: 4 * FP, vy: 0, rope: -1 } as SwingRaceState;
  const took = down(past);
  ok(took.rope === 2 && took.race.home.ring === 2 && took.race.best === three.anchors[2]!.x, "course: a vine flown past never holds up the progress");
  // One release, over and over.
  for (const level of ACTION_LEVELS) {
    let far = 0;
    for (const seed2 of SWING_V21_DEAL[level].slice(0, FULL ? 12 : 3))
      for (const hold of [16, 22, 28, 34, 40, 48]) {
        let r = swingRaceInit(seed2, level);
        let since = 0, off = 0;
        while (!r.ended) {
          let e = null;
          const on = r.rope >= 0;
          since = on ? since + 1 : 0;
          off = on || (r.respawn ?? 0) > 0 ? 0 : off + 1;
          if (on && since === hold && !(r.respawn ?? 0)) e = release(r.tick + 1);
          else if (!on && off >= 8 && off % 10 === 8) e = press(r.tick + 1);
          else if (!on && off >= 8 && off % 10 === 7) e = release(r.tick + 1);
          r = swingRaceStep(r, e);
        }
        if (r.race.finishTick !== null) far++;
      }
    ok(far === 0, `course: ${level}: letting go after the same time at every vine never reaches the line (${far} did)`);
  }
}

/* 7. The end. */
{
  const s = { ...hung(bare([[700, 400]]), 0), rope: -1, x: 990 * FP, y: 400 * FP, vx: 6 * FP, vy: 0 } as SwingRaceState;
  const end = { ...s, race: { ...s.race, finishX: 1010 * FP } };
  const won = until(end, (q) => q.ended > 0);
  ok(won.race.finishTick === won.tick && won.x >= 1010 * FP && won.race.best === won.race.finishX, "end: over the line in the air is a finish");
  const water = { ...end, y: (SR.river - SR.body) * FP - 100, vy: 3 * FP, x: 1006 * FP } as SwingRaceState;
  ok(swingRaceStep(water, null).race.finishTick !== null, "end: the line counts before a fall on the same tick");
  const pad = { ...s.ledges![0]!, x: 1030 * FP, top: 430 * FP, half: 60 * FP };
  const landed = until({ ...s, ledges: [s.ledges![0]!, pad], race: { ...s.race, finishX: 1090 * FP } } as SwingRaceState, (q) => q.ended > 0);
  ok(landed.race.finishTick !== null && landed.ledgeOn === 1, "end: a landing on the last platform is a finish");
  // At the buzzer.
  const buzz = swingRaceStep({ ...end, tick: SR.runTicks - 1, x: 940 * FP } as SwingRaceState, null);
  ok(buzz.ended === 1 && buzz.tick === SR.runTicks && buzz.race.finishTick === SR.runTicks && swingRaceScore(buzz) === 150, "end: a flight already in the air at the buzzer is flown out, worth 150");
  const short = swingRaceStep({ ...s, tick: SR.runTicks - 1 } as SwingRaceState, null);
  ok(short.ended === 1 && short.race.finishTick === null && swingRaceScore(short) < 150, "end: one that falls short is not a finish");
  const holding = swingRaceStep({ ...hung(end, 0), tick: SR.runTicks - 1 } as SwingRaceState, null);
  ok(holding.ended === 1 && holding.race.finishTick === null, "end: on a vine at the buzzer the run just ends");
}

/* 8. The camera. */
for (const level of ACTION_LEVELS) {
  let step = 0, pan = 0, jerk = 0, off = 0, back = 0, left = 0, n = 0, held = 0, seen = 0;
  for (const seed of SWING_V21_DEAL[level].slice(0, FULL ? 20 : 4)) {
    const plan = swingRacePlan(swingRaceInit(seed, level));
    // The planned run, and the same run with one catch missed: early, further on, and late.
    for (const missed of [-1, 4, 8, 14, 20]) {
      const clumsy = missed >= 0;
      const catches = plan.events.filter((e) => e.k === 12 && e.a === 1);
      const at = new Map(plan.events.filter((e) => !(clumsy && e === catches[missed])).map((e) => [e.t, e]));
      let s = swingRaceInit(seed, level);
      let v = 0;
      while (!s.ended && (!clumsy || s.tick < 2000)) {
        const was = s;
        s = swingRaceStep(s, at.get(s.tick + 1) ?? null);
        const dv = s.camX - was.camX;
        if ((s.respawn ?? 0) || (was.respawn ?? 0)) pan = Math.max(pan, Math.abs(dv));
        else step = Math.max(step, Math.abs(dv));
        if (!(s.respawn ?? 0) && !(was.respawn ?? 0)) jerk = Math.max(jerk, Math.abs(dv - v));
        if (!(s.respawn ?? 0) && !clumsy && dv < -2 * FP) back++;
        v = dv;
        const sx = (s.x - s.camX) / FP;
        if (!(s.respawn ?? 0) && (sx < 30 || sx > SR.viewW - 30)) off++;
        if (!clumsy) {
          n++;
          left += sx / SR.viewW;
          if (s.rope >= 0 && s.anchors[s.rope + 1]) {
            held++;
            if ((s.anchors[s.rope + 1]!.x - s.camX) / FP <= SR.viewW) seen++;
          }
        }
      }
    }
  }
  ok(step <= 16 * FP, `camera: ${level}: never more than 16 px in a tick through catches, releases, sections and landings (${(step / FP).toFixed(1)})`);
  ok(pan <= 64 * FP, `camera: ${level}: a fall pans back over the hold, never in one go (${(pan / FP).toFixed(1)} px a tick at most)`);
  ok(jerk <= 4 * FP, `camera: ${level}: no sudden change of pace (${(jerk / FP).toFixed(1)} px a tick at most)`);
  ok(off === 0, `camera: ${level}: the hero is always in the view (${off} ticks out)`);
  ok(seen / held > 0.85, `camera: ${level}: the next vine is in view from the one held (${((100 * seen) / held).toFixed(0)} % of ticks)`);
  ok(back / n < 0.02, `camera: ${level}: hardly ever moves back on a clean run (${((100 * back) / n).toFixed(1)} % of ticks)`);
  ok(left / n > 0.15 && left / n < 0.4, `camera: ${level}: the hero is about a third of the way across (${((100 * left) / n).toFixed(0)} %)`);
}

/* 9. Scoring. */
{
  ok(SWING_RACE_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join() === "core 150,pace 50", "score: Course 150 and Speed 50");
  for (const level of ACTION_LEVELS) {
    const cfg = SWING_RACE_LEVELS[level];
    const s = { ...swingRaceInit(1, level), acted: 1, ended: 1, tick: SR.runTicks } as SwingRaceState;
    const span = s.race.finishX - s.race.startX;
    const at = (x: number) => swingRaceScore({ ...s, race: { ...s.race, best: s.race.startX + x } });
    let last = 0;
    let rising = true;
    for (let i = 0; i < 200; i++) {
      const v = at(Math.trunc((span * i) / 200));
      rising &&= v >= last && v < 150;
      last = v;
    }
    ok(rising && at(span - 1) === 149 && at(0) === 1, `score: ${level}: rises with the course held, 149 just short of the line`);
    const won = (tick: number) => swingRaceScore({ ...s, tick, race: { ...s.race, best: s.race.finishX, finishTick: tick } });
    ok(won(cfg.target) === 200 && won(cfg.target - 300) === 200 && won(SR.runTicks) === 150 && won(cfg.target + 90) < 200, `score: ${level}: 200 at ${cfg.target / 60} s, 150 on the buzzer`);
    ok(swingRaceScore({ ...s, streak: 40, race: { ...s.race, bestStreak: 40, skips: 3 } }) === 1, `score: ${level}: the streak and shortcuts alone earn nothing`);
  }
  ok(swingRaceScore(until(swingRaceInit(1, "hard"), () => false)) === 0, "score: an untouched run is 0");
  const seed = SWING_V21_DEAL.normal[0]!;
  const plan = swingRacePlan(swingRaceInit(seed, "normal"));
  const r = swingRaceProof(seed, "normal", plan.events);
  ok(r.storedMs === Math.round(SWING_TIME_MS - (plan.finish! * 1000) / 60), `time: the round keeps the verified finish time (${r.storedMs} ms left)`);
  const cut = swingRaceProof(seed, "normal", plan.events.slice(0, 21));
  ok(cut.storedMs === 0 && cut.score > 0 && cut.score < 150 && cut.extra["finishTick"] === 0, "time: no finish, no time left");
  ok(swingRaceStdParts(r.state).reduce((a, p) => a + p.points, 0) === 200, "score: the parts add up to it");
}

/* 10. The replay. */
for (const level of ACTION_LEVELS) {
  const seed = SWING_V21_DEAL[level][1]!;
  const plan = swingRacePlan(swingRaceInit(seed, level));
  const { raw, state } = swingRaceProof(seed, level, plan.events);
  const a = replaySwingRun(seed, raw, 21, undefined, level);
  const b = replaySwingRun(seed, raw, 21, undefined, level);
  ok(isSwingRaceState(a.state) && JSON.stringify(a.state) === JSON.stringify(b.state) && swingCheckpoint(a.state).checksum === swingCheckpoint(state).checksum && !a.flagged, `replay: ${level}: the same log is the same run`);
  const lied = replaySwingRun(seed, raw.replace(/^([^|]+)\|[^|]+/, "$1|7"), 21, undefined, level);
  ok(decodeSwingRun(raw).claimedScore === 200 && lied.score === 200 && lied.flagged, `replay: ${level}: a false claim is flagged and the server's score stands`);
  const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
  ok(whole(a.state), `replay: ${level}: whole numbers only`);
  let s = swingRaceGames[level].init(seed) as SwingRaceState;
  const at = new Map(plan.events.map((e) => [e.t, e]));
  let share = 0;
  let forward = true;
  while (!s.ended) {
    s = swingRaceStep(s, at.get(s.tick + 1) ?? null);
    const pr = COURSE_GHOSTS["swing"]!.read(s as never)!.pr ?? -1;
    forward &&= pr >= share && pr <= 1000;
    share = pr;
  }
  ok(forward && share === 1000 && swingRaceShare(s, SWING_RACE_OF) === SWING_RACE_OF, `strip: ${level}: the progress never goes back and is whole over the line`);
}

/* 11. The picture. */
{
  Object.defineProperty(globalThis, "document", { configurable: true, value: { documentElement: { dataset: {} }, createElement: () => createCanvas(1, 1) } });
  const { drawSwingArt } = await import("../src/lib/arcade/swing.renderer");
  const W = SR.viewW, H = SR.worldH;
  const paint = (s: SwingRaceState) => {
    const c = createCanvas(W, H);
    drawSwingArt(c.getContext("2d") as never, s as never, { width: W, height: H });
    return c.getContext("2d").getImageData(0, 0, W, H).data;
  };
  /** Where two frames differ inside a window: left, right, top, bottom (edges, px). */
  const diff = (p: Uint8ClampedArray, q: Uint8ClampedArray, x0: number, x1: number, y0: number, y1: number, by = 40) => {
    let l = 9999, r = -1, t = 9999, b = -1;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4;
      if (Math.abs(p[i]! - q[i]!) + Math.abs(p[i + 1]! - q[i + 1]!) + Math.abs(p[i + 2]! - q[i + 2]!) > by) [l, r, t, b] = [Math.min(l, x), Math.max(r, x + 1), Math.min(t, y), Math.max(b, y + 1)];
    }
    return { l, r, t, b };
  };
  const base = { ...hung(bare([[700, 300]]), 0), tick: 50, camX: 500 * FP } as SwingRaceState;
  const plain = paint(base);
  const near = (a: number, b: number) => Math.abs(a - b) <= 2;
  const rock = diff(paint({ ...base, race: { ...base.race, blocks: [{ x0: 800 * FP, x1: 830 * FP, y0: 440 * FP, y1: H * FP }] } }), plain, 270, 470, 200, 700, 12);
  ok(near(rock.l, 300) && near(rock.r, 330) && near(rock.t, 440), `picture: a rock is drawn on its own edges (${JSON.stringify(rock)})`);
  const trunk = diff(paint({ ...base, race: { ...base.race, blocks: [{ x0: 800 * FP, x1: 840 * FP, y0: 0, y1: 350 * FP }] } }), plain, 270, 470, 120, 700, 12);
  ok(near(trunk.l, 300) && near(trunk.r, 340) && near(trunk.b, 350), `picture: a trunk is drawn on its own edges (${JSON.stringify(trunk)})`);
  // A platform's deck: its top and its two ends.
  const deck = { ...base.ledges![0]!, x: 820 * FP, top: 520 * FP, half: 28 * FP };
  const pic = paint({ ...base, ledges: [deck, base.ledges![1]!], race: { ...base.race, best: 9e6 } });
  const lit = (x: number, y: number) => { const i = (y * W + x) * 4; return pic[i]! > 120 && pic[i]! > pic[i + 2]! + 40; };
  const row = Array.from({ length: W }, (_, x) => x).filter((x) => lit(x, 520 + 3));
  const col = Array.from({ length: 60 }, (_, k) => 490 + k).filter((y) => lit(310, y));
  ok(row.length > 0 && near(row[0]!, 292) && near(row[row.length - 1]! + 1, 348), `picture: a platform is as wide as its landing (${row[0]} to ${(row[row.length - 1] ?? 0) + 1})`);
  ok(col.length > 0 && Math.abs(col[0]! - 520) <= 2 && SWING_LEDGE_THICK > 0, `picture: its top is the landing line (${col[0]})`);
  // The hero, in the air and on a vine, inside the body.
  for (const [name, s] of [["held", base], ["flying", { ...base, rope: -1, vx: 0, vy: FP } as SwingRaceState]] as const) {
    const blinked = paint({ ...s, respawn: 5, tick: 52 } as SwingRaceState), solid = paint({ ...s, respawn: 5, tick: 48 } as SwingRaceState);
    const cx = (s.x - s.camX) / FP, cy = s.y / FP;
    const d = diff(blinked, solid, Math.round(cx) - 24, Math.round(cx) + 24, Math.round(cy) - (name === "held" ? 13 : 26), Math.round(cy) + 26, 90);
    ok(d.l >= cx - 16 && d.r <= cx + 16 && d.t >= cy - 16 && d.b <= cy + 16 && d.b - d.t >= 16, `picture: the hero (${name}) is within 2 px of the body (${JSON.stringify(d)} round ${cx.toFixed(0)}, ${cy.toFixed(0)})`);
  }
  // The run picture.
  const seed = SWING_V21_DEAL.normal[0]!;
  const plan = swingRacePlan(swingRaceInit(seed, "normal"));
  const whole = traceSwingRun(seed, swingRaceProof(seed, "normal", plan.events).raw, 21)!;
  ok(whole.finished && whole.percent === 100 && whole.falls === 0 && whole.race !== undefined && whole.stretches.every((s) => s.state === "cleared"), "reveal: the run picture shows a whole course");
  const part = traceSwingRun(seed, swingRaceProof(seed, "normal", plan.events.slice(0, 21)).raw, 21)!;
  ok(!part.finished && part.percent < 100 && part.stretches.filter((s) => s.state === "current").length === 1 && part.stretches.some((s) => s.state === "ahead"), "reveal: an unfinished one ends where it got to");
}

for (const f of failures) console.log(`  - ${f}`);
console.log(`${failures.length ? "FAIL" : "PASS"} swing-race-check: ${checks - failures.length} of ${checks} checks${FULL ? " (full)" : ""}`);
process.exit(failures.length ? 1 : 0);
