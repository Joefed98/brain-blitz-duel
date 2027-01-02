/**
 * Players for the puzzles the repo's kits don't play at three skills (2 Jan 2027, scripts/difficulty/measure.ts): Crowns,
 * Round Trip, Ball Tracker, Common Ground, True Colours, One Match, Tight Fit and Landing Lights. Script-only. Each plays
 * from what a person sees, makes that person's mistakes and returns the phone's own answer; the server's grader scores it.
 * Every time below is a stated modelling assumption for a good player; `skill.pace` scales it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { thinkMs, type Play, type Rng, type Skill, type Step } from "../puzzle-fairness/kit";
import { btlBoard, btlDealOf, btlGroups, btlHome, btlTap, encodeBtl, type BtlAction } from "../../src/lib/duel/ballTrackLogic";
import { COMMON_GROUND_LOCK_MS, commonSymbol, encodeCommonGroundTaps, type CommonGroundTap } from "../../src/lib/duel/commonGround";
import { decodeQueens, encodeQueens } from "../../src/lib/duel/queens";
import { queensForcedStarts, queensSolveLikeAPerson } from "../../src/lib/duel/queens.server";
import { encodeRoundTrip, heldKarp, loopLengthKm, roundTripCosts, type RoundTripEvent } from "../../src/lib/duel/roundTrip";
import { TC_FIRST_MS, TC_FLIP_MS, TC_LOCK_MS, encodeTrueColours, trueColoursRule, type TrueColoursTap } from "../../src/lib/duel/trueColours";
import { OM_CATCH, omBombs, oneMatchGameFor, oneMatchRevOf } from "../../src/lib/arcade/onematch";
import { omTries, omWinEvents } from "../../src/lib/arcade/onematchDeal";
import { TF_CHARGE, TF_INPUT, tfPlan, tfSolve, tfSolvePair, tfTurning, tightFitGameFor, tightFitRevOf } from "../../src/lib/arcade/tightfit";
import { LL_CHECKPOINT_INTERVAL, LL_FP, LL_HELIPAD, LL_HELI_C, LL_INPUT, LL_OFF, LL_TOUCH, LL_WARN, landingApproach, landingClone, landingGameFor, landingIsOver, landingRunways, landingAdvance, type LandingState } from "../../src/lib/arcade/landing";
import { pipesValvePlay as pipes, safeSlipsPlay as safe } from "../puzzle-fairness/kits-dec22";
import { topsyCleared, topsyMove, topsyStart, topsyTilt } from "../../src/lib/duel/topsy";
import { TOPSY_READ_S, TOPSY_SKILLS, TOPSY_TILT_S } from "../d5-remodels/bots";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { oneMatchPhoneRun } from "../onematch-run";
import { tightFitPhoneRun } from "../tightfit-run";
import { landingPhoneRun } from "../landing-run";

import { canPour, decodeTubeMoves, encodeTubeLog, pour, type TubeMove, type TubeState, type TubeToken } from "../../src/lib/duel/tubes";
import { encodeGear, gearLevelOf, gearPar, gearSolution, gearSolved, gearTrainOf, gearTurn, type GearAction } from "../../src/lib/duel/ringsGear";
import { encodeFlowPaths, flowGrid } from "../../src/lib/duel/flow";
import { solveFlowLikeAPerson } from "../../src/lib/duel/flowHuman.server";
import { encodeLamps } from "../../src/lib/duel/lightUp";
import { chainBoardIndex, chainCycleAt, chainRequiredAt, chainReversedAt, chainRules, chainTimeLimitMs, encodeChainAnswer, replayChain, type ChainTap } from "../../src/lib/duel/chain";
import { TD_CHECKPOINT_INTERVAL, TD_CONFIG, TD_H, TD_INPUT_TAP_TILE, tdApply, tenDropCheckpoint, tenDropGame, tenDropHolding, tenDropInit, tdIncoming, type TenDropState } from "../../src/lib/arcade/tenDrop";
import { encodeTenDropRun } from "../../src/lib/duel/tenDrop";
import { appendClientCounters, arcadeCounters } from "../../src/lib/arcade/diagnostics";
import { recordInput } from "../../src/lib/arcade/engine";

type P = any;
const logn = (rng: Rng, sd: number) => Math.exp(rng.normal(0, sd));

/**
 * Crowns: a crown every 3 s on a 5 × 5 and 6 s on a 7 × 7 for a good player (about 15 s and 42 s, what the everyday
 * newspaper version takes), growing with the square of the side; the crowns plain deduction can't start from, and each
 * square only a "what if" rules out, cost extra. A slip crowns a wrong square, seen and taken back.
 */
function queens(p: P, rng: Rng, skill: Skill): Play {
  const sol = rng.shuffle(p.solution as number[]);
  const forced = queensForcedStarts(p.size, p.perLine, p.regions);
  const person = queensSolveLikeAPerson(p.size, p.perLine, p.regions);
  const need = sol.length;
  const base = 6 * (p.size / 7) ** 2 * (p.perLine > 1 ? 0.75 : 1);
  const whatIf = (Math.min(1, (need - Math.min(need, forced)) / need) * 0.35 + Math.min(20, person.eliminations) * 0.04);
  const cells = decodeQueens("", p.size);
  const steps: Step[] = [];
  let t = thinkMs(rng, 1.5, skill);
  sol.forEach((c, i) => {
    // The last crowns fall into place.
    const late = 1.35 - 0.7 * (i / Math.max(1, need - 1));
    t += thinkMs(rng, base * (1 + whatIf) * late, skill);
    if (rng.chance(skill.err * 0.6)) {
      const wrong = rng.below(cells.length);
      if (!cells[wrong] && !(p.solution as number[]).includes(wrong)) {
        cells[wrong] = 1;
        steps.push({ answer: encodeQueens(cells), atMs: t });
        cells[wrong] = 0;
        t += thinkMs(rng, base * 0.8, skill);
        steps.push({ answer: encodeQueens(cells), atMs: t });
      }
    }
    cells[c] = 1;
    steps.push({ answer: encodeQueens(cells), atMs: t });
  });
  return { steps };
}

/**
 * Round Trip: a beginner goes to the nearest town next, undoing nothing; a good player starts from a nearest-town loop and
 * mends the crossings and bad legs they notice (each possible swap noticed half the time); a master notices 95 %. Reading the
 * map takes 0.5 s a town (good), drawing a leg 0.9 s. The river's charges are weighed by all but misread as often as slips.
 */
function roundtrip(p: P, rng: Rng, skill: Skill): Play {
  const C = roundTripCosts(p);
  const n = C.length;
  const notice = skill.err >= 0.2 ? 0.1 : skill.err >= 0.05 ? 0.5 : 0.95;
  const felt = C.map((row) => row.map((c) => c * logn(rng, skill.err * 0.6)));
  const tour = [0];
  const left = new Set(Array.from({ length: n - 1 }, (_, i) => i + 1));
  while (left.size) {
    const here = tour[tour.length - 1]!;
    const next = [...left].sort((a, b) => felt[here]![a]! - felt[here]![b]!)[0]!;
    tour.push(next);
    left.delete(next);
  }
  let best = loopLengthKm(C, tour);
  let mended = 0;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) {
      const t2 = [...tour.slice(0, i), ...tour.slice(i, j + 1).reverse(), ...tour.slice(j + 1)];
      const moved = [...tour];
      const [town] = moved.splice(i, 1);
      moved.splice(j, 0, town!);
      for (const cand of [t2, moved]) {
        const len = loopLengthKm(C, cand);
        if (len < best - 0.05 && rng.chance(notice)) {
          tour.splice(0, n, ...cand);
          best = len;
          mended++;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  if (notice > 0.9) {
    const exact = heldKarp(C);
    if (rng.chance(0.6)) tour.splice(0, n, ...exact.tour);
  }
  const river = p.river ? 1.4 : 1;
  let t = thinkMs(rng, 0.5 * n * river * (1 + mended * 0.1), skill);
  const ev: RoundTripEvent[] = [];
  const steps: Step[] = [];
  for (const town of [...tour.slice(1), 0]) {
    t += thinkMs(rng, 0.9 * river, skill);
    ev.push({ k: "join", town, t: Math.round(t) });
    steps.push({ answer: encodeRoundTrip(ev), atMs: Math.round(t) });
  }
  // They look the loop over before pressing Finish.
  const end = Math.round(t + thinkMs(rng, 1.2, skill));
  if (p.roundTripRev >= 2) ev.push({ k: "finish", t: end });
  steps.push({ answer: encodeRoundTrip(ev), atMs: end });
  return { steps, timed: true };
}

/**
 * Ball Tracker: follows the marbles down in the head, one paddle a third of a second (a good player), for one setting after
 * another, nearest the dealt start first, until one is judged right. A misread paddle (a tenth of the slip rate each)
 * spoils that reading, so a wrong setting may be sent down and the right one passed over; each Go is watched (0.35 s a marble).
 */
function balltrack(p: P, rng: Rng, skill: Skill, limit: number): Play {
  const d = btlDealOf(p)!;
  const b = btlBoard(d.level);
  const groups = btlGroups(b);
  const all: { mask: number; flips: number; home: number }[] = [];
  for (let m = 0; m < 1 << groups.length; m++) {
    const cfg = d.start.slice();
    groups.forEach((g, k) => m & (1 << k) && btlTap(b, cfg, g));
    all.push({ mask: m, flips: [...m.toString(2)].filter((c) => c === "1").length, home: btlHome(b, cfg, d.colours) });
  }
  const order = rng.shuffle(all).sort((x, y) => x.flips - y.flips || 0);
  const hops = b.balls * 3.2;
  // A person rules out most settings from the first marbles: a wrong one is read for a third of its length.
  const acts: BtlAction[] = [];
  const steps: Step[] = [];
  let t = thinkMs(rng, 2, skill);
  let now = 0;
  const wrongRead = 1 - (1 - skill.err * 0.1) ** hops;
  const queue = [...order];
  // The master prunes: a goal-first look at the cups leaves a fraction of the settings to read.
  const prune = skill.pace <= 0.6 ? 0.3 : skill.pace <= 1.2 ? 0.5 : 0.8;
  while (queue.length && t < limit) {
    const s = queue.shift()!;
    const good = s.home === d.colours.length;
    if (!good && !rng.chance(prune)) continue;
    t += thinkMs(rng, 0.34 * hops * (good ? 1 : 0.35), skill);
    const judged = rng.chance(wrongRead) ? !good : good;
    if (good && !judged) {
      queue.push(s);
      continue;
    }
    if (!good && (!judged || !rng.chance(0.3))) continue;
    groups.forEach((g, k) => {
      if ((s.mask ^ now) & (1 << k)) {
        t += 250 + 250 * skill.pace;
        acts.push({ k: "t", i: g, t: Math.round(t) });
      }
    });
    now = s.mask;
    t += 400;
    acts.push({ k: "g", t: Math.round(t) });
    steps.push({ answer: encodeBtl(acts), atMs: Math.round(t) });
    if (good) break;
    t += 350 * b.balls;
  }
  return { steps, timed: true };
}

/**
 * Common Ground: a good player finds the shared picture of two cards of eight in about 1.6 s (the card game's own pace),
 * in proportion to the pictures on a card to the power 1.2, a sixth longer for look-alikes; finds spread widely (some are
 * seen at once). A slip taps the wrong picture and waits out the lock.
 */
function commonground(p: P, rng: Rng, skill: Skill, limit: number): Play {
  const per = p.cards[0].length;
  const look = (p.level ?? "normal") === "expert" ? 1.17 : 1;
  const taps: CommonGroundTap[] = [];
  let t = 400;
  for (let i = 0; i + 1 < p.cards.length; i++) {
    const common = commonSymbol(p.cards[i], p.cards[i + 1]);
    t += skill.reactionMs + 150 + thinkMs(rng, 1.25 * (per / 8) ** 1.2 * look, skill, 0.5);
    if (rng.chance(skill.err * 0.35)) {
      if (t > limit) break;
      taps.push({ s: p.cards[i].find((s: number) => s !== common), t: Math.round(t) });
      t += COMMON_GROUND_LOCK_MS + 300;
    }
    if (t > limit) break;
    taps.push({ s: common, t: Math.round(t) });
  }
  return { steps: [{ answer: encodeCommonGroundTaps(taps), atMs: limit }], timed: true };
}

/**
 * True Colours: a true object is seen in 0.75 s (a good player), the absent one worked out in 1.15 s; a third object pictured
 * costs a fifth more, a clue in words a quarter more. A slip (a third of the slip rate) grabs another object; a card not
 * answered inside its own window expires.
 */
function truecolours(p: P, rng: Rng, skill: Skill): Play {
  const rule = trueColoursRule(p) as any;
  const per = rule.windowMs as number;
  const taps: TrueColoursTap[] = [];
  let start = TC_FIRST_MS;
  const objects = Number(rule.n);
  for (let i = 0; i < (p.answers as number[]).length; i++) {
    const card = p.cards[i];
    const items = card.items ?? card;
    const clues = items.length;
    const words = items.some((x: any) => x.word) ? 1.25 : 1;
    const isTrue = items.some((x: any) => x.o === x.c && !x.flip);
    const base = (isTrue ? 0.6 : 1) * (clues >= 3 ? 1.2 : 1) * words * (1 + (objects - 5) * 0.05);
    const rt = skill.reactionMs * 0.6 + thinkMs(rng, base, skill, 0.3);
    const o = p.answers[i];
    if (rt > per) {
      start += per + TC_FLIP_MS;
      continue;
    }
    const slip = rng.chance(skill.err * 0.35);
    taps.push({ o: slip ? (o + 1 + rng.below(objects - 1)) % objects : o, t: Math.round(start + rt) });
    start += rt + (slip ? TC_LOCK_MS : TC_FLIP_MS);
  }
  return { steps: [{ answer: encodeTrueColours(taps), atMs: Math.round(start) }], timed: true };
}

/**
 * One Match: reads chains in the head, bomb after bomb, half a second a bomb followed (a good player), starting from the
 * bombs fewest arms point at; holds the best so far and lights it when sure, or when the match is nearly out. A reading is
 * off by a few bombs at the slip rate.
 */
function onematch(p: P, rng: Rng, skill: Skill): Play {
  const burn = 17;
  const plans: { start: number; turns: number; at: number }[] = p.boards.map((board: any) => {
    const total = omBombs(board);
    const tries = rng.shuffle(omTries(board));
    // The eye is drawn to the better starts: sorted by a noisy guess of what each blows, noisier for the weaker player.
    const guess = tries.map((x) => ({ x, g: x.count + rng.normal(0, 1.5 + 12 * skill.err + 0.5 * skill.pace) })).sort((a, b) => b.g - a.g);
    let t = 600 + thinkMs(rng, 0.8, skill);
    let best = guess[0]!.x;
    let seen = -1;
    for (const { x } of guess) {
      const cost = thinkMs(rng, 0.17 * x.count + 0.3, skill, 0.25);
      if (t + cost > (burn - 2.2) * 1000) break;
      t += cost;
      const read = Math.min(total, Math.max(1, rng.chance(skill.err * 0.8) ? x.count + rng.int(-3, 3) : x.count));
      if (read > seen) {
        seen = read;
        best = x;
      }
      if (read >= total) break;
    }
    return { start: best.start, turns: best.turns, at: Math.round((t + 300) * 0.06) };
  });
  const game: ArcadeInputEvent[] = [];
  const pick = new Map<any, (typeof plans)[number]>(p.boards.map((b: any, i: number) => [b, plans[i]!]));
  // The log is built board by board on the game's own clock.
  const g = oneMatchGameFor(p.level ?? "normal", p.boards, oneMatchRevOf(p));
  let s: any = g.init(p.seed);
  let board = -1;
  const at = new Map<number, ArcadeInputEvent>();
  while (!g.isOver(s)) {
    if (s.i !== board) {
      board = s.i;
      const plan = pick.get(p.boards[board])!;
      for (const e of omWinEvents(p.boards[board], plan, s.tick + plan.at, oneMatchRevOf(p) > 1 ? OM_CATCH : 0)) {
        game.push({ ...e, d: 0 });
        at.set(e.t, { ...e, d: 0 });
      }
    }
    s = g.step(s, (at.get(s.tick + 1) ?? null) as any);
  }
  return { steps: [{ answer: oneMatchPhoneRun(p, game).answer, atMs: Math.round(s.tick / 0.06) }], timed: true };
}

/**
 * Topsy-Turvy: the fairness kit's player (par's stored route, its reading and choosing times), except that a slip is a wrong
 * tilt taken back. The kit plays the right tilt early and undoes that, which on a board's last tilt clears the board and
 * leaves the Undo to spoil the next one, so its people often never finish whatever the clock.
 */
function gravity(p: P, rng: Rng, skill: Skill): Play {
  const ts = TOPSY_SKILLS[skill.level] ?? skill;
  const think = (s: number) => Math.round(s * ts.pace * (0.65 + 0.7 * rng.next()) * 1000);
  const tokens: string[] = [];
  const steps: Play["steps"] = [];
  let at = 0;
  for (const [b, board] of p.boards.entries()) {
    const load = board.starts.length / 6;
    const walls = new Set<number>(board.walls);
    let state = topsyStart(board);
    const tilt = (d: string) => (board.bar || board.spins ? topsyMove(board, state, d as "U") : topsyTilt(board, walls, state, d as "U"));
    at += think(TOPSY_READ_S * load);
    for (const d of p.boardSolutions[b] as string) {
      if (rng.next() < ts.err * load) {
        const wrong = (["U", "D", "L", "R"] as const).filter((x) => x !== d && tilt(x).moved && !topsyCleared(tilt(x).state));
        at += think(TOPSY_TILT_S * 1.6 * Math.sqrt(load));
        if (wrong.length) tokens.push(wrong[rng.below(wrong.length)]!, "X");
      }
      at += think(TOPSY_TILT_S * Math.sqrt(load));
      tokens.push(d);
      state = tilt(d).state;
      steps.push({ answer: tokens.join(""), atMs: at });
    }
  }
  return { steps };
}

/**
 * Tight Fit: reading a wall takes 0.55 s for a small crystal and 0.2 s more a cube past three and a turn past one (a good
 * player), the next wall of a pair already read at half the time; a swipe every 0.25 s × pace; a slip turns it the wrong way,
 * which costs a look and the turn back; the charge is pressed once it is seen to fit.
 */
function tightfit(p: P, rng: Rng, skill: Skill): Play {
  const g = tightFitGameFor(p.level ?? "normal", p.walls, tightFitRevOf(p));
  let s: any = g.init(p.seed);
  const log: ArcadeInputEvent[] = [];
  let wall = -1;
  let queue: { a: number; gap: number }[] = [];
  let next = 0;
  while (!g.isOver(s)) {
    if (s.i !== wall) {
      const second = wall >= 0 && p.walls[s.i]?.pair === 2;
      wall = s.i;
      const w = p.walls[wall];
      const plan = [...(tfPlanFrom(p.walls, wall, s.way) ?? [])];
      // Only a player who reads both walls of a pair goes through the first the right way; the plan already does.
      const think = (0.55 + 0.2 * Math.max(0, w.cubes.length - 3) + 0.28 * Math.max(0, plan.length - 1)) * (second ? 0.5 : w.pair === 1 ? 1.5 : 1);
      queue = [];
      const swipe = () => Math.max(11, Math.round(15 * Math.max(0.75, skill.pace)));
      for (const a of plan) {
        if (rng.chance(skill.err * 0.6)) {
          const wrong = (a + 2 + rng.below(4)) % 6;
          queue.push({ a: wrong, gap: swipe() }, { a: wrong ^ 1, gap: Math.round(30 * skill.pace + skill.reactionMs * 0.06) });
        }
        queue.push({ a, gap: swipe() });
      }
      queue.push({ a: TF_CHARGE, gap: Math.round((skill.reactionMs + 100) * 0.06) });
      next = s.tick + Math.round((skill.reactionMs + thinkMs(rng, think, skill, 0.25)) * 0.06);
      if (s.charge) queue.unshift({ a: 7, gap: 2 });
      if (s.charge) next = s.tick + 1;
    }
    let e: ArcadeInputEvent | null = null;
    if (queue.length && s.tick + 1 >= next && s.pause === 0 && !(queue[0]!.a < 6 && tfTurning(s))) {
      const q = queue.shift()!;
      e = { t: s.tick + 1, k: TF_INPUT, a: q.a, b: 0, c: 0, d: 0 };
      log.push(e);
      next = s.tick + 1 + (queue[0]?.gap ?? 0) + (q.a === 7 ? Math.round((skill.reactionMs + thinkMs(rng, 0.5, skill)) * 0.06) : 0);
    }
    s = g.step(s, e as any);
  }
  return { steps: [{ answer: tightFitPhoneRun(p, log).answer, atMs: Math.round(s.tick / 0.06) }], timed: true };
}
/** The shortest turns through this wall (and, for the first of a pair, through both) from the way round it stands now. */
function tfPlanFrom(walls: any[], i: number, way: number): number[] | null {
  const w = walls[i]!;
  if (w.pair === 1 && walls[i + 1]) return tfSolvePair(w, walls[i + 1], way)?.[0] ?? tfSolve(w.cubes, w.hole, way);
  return tfSolve(w.cubes, w.hole, way) ?? tfPlan([w])[0]!;
}

/**
 * Landing Lights: takes the planes one at a time, the low on fuel first, then the longest waiting. For each they picture the
 * straight line in and, if that looks like a clash, a way round by one point (a good player looks at four, a master ten, a
 * beginner one); a clash is overlooked at the slip rate. Looking takes 0.5 s and drawing 0.35 s (good). Between planes they
 * watch for two about to touch and send one the long way round.
 */
function landing(p: P, rng: Rng, skill: Skill): Play {
  const level = p.level ?? "normal";
  const g = landingGameFor(level, p.arrivals, p.landingRev ?? 1);
  let s = g.init(p.seed) as LandingState;
  const log: ArcadeInputEvent[] = [];
  const looks = skill.pace <= 0.6 ? 20 : skill.pace <= 1.2 ? 14 : 5;
  const grid: { x: number; y: number }[] = [];
  for (const x of [50, 115, 180, 245, 310]) for (const y of [120, 200, 280, 360, 440, 520]) grid.push({ x, y });
  const finals = (c: number) => {
    if (c === LL_HELI_C) return [{ x: LL_HELIPAD.x, y: LL_HELIPAD.y }];
    const r = landingRunways(level).find((q) => q.c === c)!;
    return [landingApproach(r), { x: r.x + r.dx * 12, y: r.y + r.dy * 12 }];
  };
  const drag = (x: number, y: number, route: { x: number; y: number }[], t0: number): ArcadeInputEvent[] => {
    const ev = (t: number, a: number, b: number, c: number): ArcadeInputEvent => ({ t, k: LL_INPUT, a: Math.round(a), b: Math.round(b), c, d: 0 });
    const out = [ev(t0, x, y, 1)];
    let t = t0;
    let f = { x, y };
    for (const w of route) {
      t += 4;
      f = { x: w.x, y: Math.min(640, w.y + LL_OFF) };
      out.push(ev(t, f.x, f.y, 1));
    }
    out.push(ev(t + 2, f.x, f.y, 0));
    return out;
  };
  /** Plays the board on with this drag: does the plane land, and does anything touch or come close on the way? */
  const foresee = (from: LandingState, events: ArcadeInputEvent[], id: number): { lands: boolean; crash: number; close: number } => {
    const c = landingClone(from);
    const by = new Map(events.map((e) => [e.t, e]));
    const end = c.tick + 720;
    const close0 = c.close;
    while (c.tick < end && !landingIsOver(c)) {
      landingAdvance(c, by.get(c.tick + 1) ?? null);
      if (c.crash) return { lands: false, crash: 1000 - (c.tick - from.tick), close: c.close - close0 };
      if (!c.planes.some((q) => q.id === id)) return { lands: c.landings.some((l) => l.id === id), crash: 0, close: c.close - close0 };
    }
    return { lands: false, crash: 0, close: c.close - close0 };
  };
  /** The two planes that touch within `ticks` if nobody draws, or null. */
  const ahead = (ticks: number): [number, number] | null => {
    const c = landingClone(s);
    for (let i = 0; i < ticks && !landingIsOver(c); i++) landingAdvance(c, null);
    return c.crash ? [c.crash.a, c.crash.b] : null;
  };
  const sight = Math.round(skill.pace <= 0.6 ? 420 : skill.pace <= 1.2 ? 300 : 150);
  let free = 60;
  while (!landingIsOver(s)) {
    if (s.tick >= free) {
      const waiting = s.planes.filter((q) => !(q.ok && q.path.length)).sort((a, b) => (a.fuel >= 0 ? a.fuel : 1e6 + a.id) - (b.fuel >= 0 ? b.fuel : 1e6 + b.id));
      // Two about to touch: the one that can be moved is looked at first.
      const danger = s.planes.find((a) => s.planes.some((b) => a.id !== b.id && Math.hypot(a.x - b.x, a.y - b.y) < (LL_WARN + 10) * LL_FP && !(a.ok && a.path.length)));
      // Two on course to touch in the next few seconds, routed or not: one is drawn again.
      const clash = rng.chance(1 - skill.err) ? ahead(sight) : null;
      const moved = clash ? (s.planes.find((a) => clash.includes(a.id) && !(a.ok && a.path.length)) ?? s.planes.find((a) => a.id === clash[rng.below(2)])) : undefined;
      const plane = moved ?? (danger && rng.chance(1 - skill.err) ? danger : waiting[0]);
      if (plane) {
        const wait = Math.max(6, Math.round((skill.reactionMs + thinkMs(rng, 0.45, skill)) * 0.06));
        // They see the board as it will be when the finger lands.
        const then = landingClone(s);
        for (let i = 0; i < wait - 1 && !landingIsOver(then); i++) landingAdvance(then, null);
        // On course to touch: either of the two may be the one to draw again.
        const which = clash && moved ? then.planes.filter((z) => clash.includes(z.id)) : then.planes.filter((z) => z.id === plane.id);
        if (which.length) {
          let bestEv: ArcadeInputEvent[] | null = null;
          let bestScore = -1e9;
          for (const q of which) {
            const x = Math.round(q.x / LL_FP);
            const y = Math.round(q.y / LL_FP);
            const end = finals(q.c);
            // Round by one point, or by two near ones (a loop to let another through).
            const via = rng.shuffle(grid);
            const routes = [end, ...via.slice(0, looks - 1).map((w, i) => (i % 3 === 2 ? [w, via[(i * 7 + 3) % via.length]!, ...end] : [w, ...end]))];
            routes.forEach((route, i) => {
              const ev = drag(x, y, route, then.tick + 1);
              const f = foresee(then, ev, q.id);
              const blind = rng.chance(skill.err * 0.3);
              const v = (f.lands ? 10 : -10) - (f.crash && !blind ? 100 + f.crash * 0.1 : 0) - (blind ? 0 : f.close * 6) - route.length * 0.6 - i * 0.02;
              if (v > bestScore) {
                bestScore = v;
                bestEv = ev;
              }
            });
          }
          if (bestEv) {
            const evs = bestEv as ArcadeInputEvent[];
            log.push(...evs);
            const by = new Map(evs.map((e) => [e.t, e]));
            const until = evs[evs.length - 1]!.t;
            while (s.tick < until && !landingIsOver(s)) s = g.step(s, (by.get(s.tick + 1) ?? null) as any) as LandingState;
            free = s.tick + Math.round(thinkMs(rng, 0.35, skill) * 0.06);
            continue;
          }
        }
      }
    }
    s = g.step(s, null as any) as LandingState;
  }
  void LL_CHECKPOINT_INTERVAL;
  void LL_TOUCH;
  return { steps: [{ answer: landingPhoneRun(p, log).answer, atMs: Math.round(s.tick / 0.06) }], timed: true };
}

/**
 * Polypotions: the kit's pours (2.5 s a pour for a good player, the repo's own rate) on tubesRev 4's rules: a slip is a legal
 * pour into an ordinary flask, seen and undone (the kit's slips could land on the one-use vial, which refuses them).
 */
function tubes(p: P, rng: Rng, skill: Skill): Play {
  const plan = decodeTubeMoves(p.solution ?? "", p.tubes.length);
  let state: TubeState = p.tubes.map((t: number[]) => [...t]);
  const special = new Set<number>([p.vial?.flask, p.only?.flask].filter((x) => typeof x === "number"));
  const log: TubeToken[] = [];
  const steps: Step[] = [];
  let t = 0;
  const base = 2.5;
  const record = () => steps.push({ answer: encodeTubeLog(log), atMs: t });
  for (const m of plan) {
    if (rng.chance(skill.err)) {
      const wrong: TubeMove[] = [];
      for (let from = 0; from < state.length; from++) for (let to = 0; to < state.length; to++) if (from !== to && !special.has(from) && !special.has(to) && (from !== m.from || to !== m.to) && canPour(state, from, to)) wrong.push({ from, to });
      if (wrong.length) {
        t += thinkMs(rng, base, skill);
        log.push(rng.pick(wrong));
        record();
        t += thinkMs(rng, base * (rng.chance(0.5) ? 0.5 : 1.2), skill);
        log.push("undo");
        record();
      }
    }
    t += thinkMs(rng, base, skill);
    state = pour(state, m.from, m.to);
    log.push(m);
    record();
  }
  return { steps };
}

/**
 * Turntable: reads the train (2 s) and works a turn out in 3.2 s, longer with every ring past three (a fifth each) since each
 * turn moves its neighbours too; once within two turns of home it is seen at a glance. A slip is a wrong turn, undone half the
 * time and played on from otherwise (which costs turns).
 */
function rings(p: P, rng: Rng, skill: Skill): Play {
  const train = gearTrainOf({ level: gearLevelOf(p.level), train: p.train });
  let pos = [...(p.start as number[])];
  const log: GearAction[] = [];
  const steps: Step[] = [];
  const base = 3.2 * (1 + 0.2 * (train.rings.length - 3));
  let t = thinkMs(rng, 2, skill);
  const act = (a: GearAction) => {
    log.push(a);
    steps.push({ answer: encodeGear(log), atMs: a.t });
  };
  for (let guard = 0; guard < 80 && !gearSolved(pos); guard++) {
    const left = gearPar(train, pos) ?? 9;
    const plan = gearSolution(train, pos);
    if (!plan?.length) break;
    t += thinkMs(rng, left <= 2 ? base * 0.45 : base, skill);
    if (left > 2 && rng.chance(Math.min(0.6, skill.err * 2))) {
      const ring = rng.pick(train.rings.map((_, i) => i).filter((i) => i !== train.locked));
      const dir = rng.chance(0.5) ? 1 : -1;
      const was = pos;
      pos = gearTurn(train, pos, ring, dir);
      act({ k: dir === 1 ? "r" : "l", i: ring, t: Math.round(t) });
      if (rng.chance(0.5)) {
        t += thinkMs(rng, 1, skill);
        act({ k: "u", t: Math.round(t) });
        pos = was;
      }
      continue;
    }
    const m = plan[0]!;
    pos = gearTurn(train, pos, m.ring, m.dir);
    act({ k: m.dir === 1 ? "r" : "l", i: m.ring, t: Math.round(t) });
  }
  return { steps };
}

/**
 * Chroma Lines on flowRev 5: the kit's own player (5 s a line on Normal's board, by the line's length and the "what ifs" on the
 * other levels), with two lines allowed to share a bridge, which the kit would cut.
 */
function flow(p: P, rng: Rng, skill: Skill): Play {
  const sol = p.solution as number[][];
  const whatIfs = solveFlowLikeAPerson(p.pairs, p.walls ?? [], flowGrid(p)).whatIfs;
  const paths: number[][] = sol.map(() => []);
  const order = sol.map((_, i) => i).sort((a, b) => sol[a]!.length - sol[b]!.length);
  const steps: Step[] = [];
  let t = 0;
  order.forEach((i, k) => {
    const base = 0.577 * sol[i]!.length + (4 * Math.min(whatIfs, 2 * sol.length)) / sol.length + ((p.bridges?.length ?? 0) + (p.oneways?.length ?? 0)) * 0.12;
    // The last lines have nowhere else to go.
    t += thinkMs(rng, base * (k >= sol.length - 2 ? 0.6 : 1), skill);
    if (rng.chance(skill.err * 1.2)) {
      // A wrong route, seen when a later line has no way through, rubbed out and drawn again with its neighbour.
      t += thinkMs(rng, base * 1.6, skill);
    }
    paths[i] = sol[i]!;
    steps.push({ answer: encodeFlowPaths(paths), atMs: t });
  });
  return { steps };
}

/** Lamplighter with corner lamps: 4 s a lamp (the kit's rate), 2 s more for each bracket; a slip is a wrong lamp, taken back. */
function lightup(p: P, rng: Rng, skill: Skill): Play {
  const goal = rng.shuffle(p.solution as number[]);
  const walls = new Set(p.walls as number[]);
  const brackets = new Set((p.brackets ?? []) as number[]);
  const cells = p.size * (p.height ?? p.size);
  const free = Array.from({ length: cells }, (_, c) => c).filter((c) => !walls.has(c) && !brackets.has(c) && !goal.includes(c));
  // The numbers still wanting, and how open the board is, set the pace: fewer clues a square is a harder look.
  const clues = (p.numbers ? Object.keys(p.numbers).length : walls.size) as number;
  const base = 4 * Math.min(1.7, 0.8 + 0.5 * (cells / Math.max(6, clues * 6)));
  const on: number[] = [];
  const steps: Step[] = [];
  let t = 0;
  for (const lamp of goal) {
    t += thinkMs(rng, base + (lamp >= 1000 ? 2 : 0), skill);
    if (rng.chance(skill.err) && free.length) {
      const wrong = rng.pick(free);
      steps.push({ answer: encodeLamps([...on, wrong], []), atMs: t });
      t += thinkMs(rng, base * 0.8, skill);
      steps.push({ answer: encodeLamps(on, []), atMs: t });
      t += thinkMs(rng, base * 0.5, skill);
    }
    on.push(lamp);
    steps.push({ answer: encodeLamps(on, []), atMs: t });
  }
  return { steps };
}

/**
 * Spark Chain (chainDepthRev 5): 0.72 s a link for a good player (a reaction, a move and finding the charm), 6 % longer for
 * each charm over five, a quarter longer backwards, half a second more on a fresh board. Most slips are a hesitation, a third
 * a wrong charm; either snaps the chain and the board starts again, its charms now known (a fifth quicker).
 */
function chain(p: P, rng: Rng, skill: Skill): Play {
  const taps: ChainTap[] = [];
  const total = chainRules(p).length;
  const limit = chainTimeLimitMs(p);
  let t = 300 + thinkMs(rng, 0.9, skill);
  let seen = -1;
  for (let guard = 0; guard < 900 && t <= limit; guard++) {
    const r = replayChain(p, { taps, reason: "timer" }, t);
    if (r.links >= total) break;
    if (r.recover && t < r.recover.lockedUntil) t = r.recover.lockedUntil + 1;
    const board = chainBoardIndex(r.links, p);
    const need = chainRequiredAt(p, r.links)!;
    const nodes = p.boards[board] as { shape: unknown; colour: unknown }[];
    const used = r.used[board] ?? [];
    const right = nodes.findIndex((n, i) => n.shape === need.shape && n.colour === need.colour && !used.includes(i));
    const again = board <= seen && r.lastT === null;
    const len = chainCycleAt(p, r.links).length;
    let gap = skill.reactionMs * 0.55 + 150 + thinkMs(rng, 0.42 * (1 + 0.06 * (len - 5)), skill) * (chainReversedAt(p, r.links) ? 1.25 : 1) * (again ? 0.8 : 1);
    if (board > seen) gap += thinkMs(rng, 0.5, skill);
    const slip = rng.chance(skill.err * 0.22 * (chainReversedAt(p, r.links) ? 1.5 : 1));
    if (slip && !rng.chance(0.34)) gap += thinkMs(rng, 1.2, skill);
    const wrong = slip && rng.chance(0.34);
    t += gap;
    seen = Math.max(seen, board);
    // The window may have run out while they looked: the chain then stands at the board's first charm.
    const now = replayChain(p, { taps, reason: "timer" }, t);
    if (now.recover && t < now.recover.lockedUntil) { t = now.recover.lockedUntil + 1; continue; }
    if (now.links !== r.links) continue;
    if (t > limit) break;
    taps.push({ node: wrong ? (right + 1 + rng.below(nodes.length - 1)) % nodes.length : right, t: Math.round(t) });
  }
  const end = Math.min(limit, taps.at(-1)?.t ?? limit);
  return { steps: [{ answer: encodeChainAnswer({ taps, reason: replayChain(p, { taps, reason: "timer" }).links >= total ? "complete" : "timer" }), atMs: end }], timed: true };
}

/**
 * Tenfall (tenRev 9): reads the board and adds a tile in 0.45 s and a reaction (the repo's kit), looking for the fewest tiles
 * on screen that make the target: two tiles deep for a beginner, three for a good player, five for a master; with no way
 * through, the biggest step that doesn't go over. A slip taps a tile at random.
 */
function tendrop(p: P, rng: Rng, skill: Skill): Play {
  const stages = (p.tenLevel?.stages ?? p.tenStages) as any[];
  const g: any = { ...tenDropGame, init: (seed: number) => tenDropInit(seed, p.tenRev, stages) };
  let s: TenDropState = g.init(p.seed);
  const events: ArcadeInputEvent[] = [];
  const cps: unknown[] = [];
  const deep = skill.pace <= 0.6 ? 5 : skill.pace <= 1.2 ? 3 : 2;
  let pending: { tick: number; id: number; col: number } | null = null;
  let next = 1;
  let finish = 0;
  while (!g.isOver(s) && s.tick < g.runTicks) {
    const t = s.tick + 1;
    if (pending && pending.tick <= t) {
      recordInput(events, { k: TD_INPUT_TAP_TILE, a: pending.col, b: pending.id, c: 0, d: 0, t }, g.inputRanges);
      pending = null;
      next = t + 1;
    } else if (!pending && t >= next && !tenDropHolding(s) && s.cleared < stages.length) {
      const wait = Math.max(2, Math.round((Math.max(skill.reactionMs * 0.8, rng.normal(skill.reactionMs, skill.reactionSd)) + thinkMs(rng, 0.45, skill)) * 0.06));
      const speed = stages[Math.min(stages.length - 1, Math.floor((t * stages.length) / g.runTicks))].speed;
      const near = s.tiles.filter((x) => x.y + speed * (wait + 8) < (TD_H - 10) * 256 && x.y + speed * wait > -TD_CONFIG.tileH * 200);
      const target = s.plan.targets[s.stage]!;
      let choice: (typeof near)[number] | undefined;
      if (near.length && rng.chance(skill.err)) choice = rng.pick(near);
      else if (near.length) {
        // Breadth first over what is on screen: the first tile of the shortest way to the target.
        const coming = tdIncoming(s).map((tile, i) => ({ id: s.nextId + i, tile, col: -1 }));
        const all = [...near, ...(deep > 2 ? coming : [])];
        let layer = near.map((x) => ({ first: x, used: [x.id], total: tdApply(x.tile, s.total) })).filter((n) => n.total !== null && n.total <= target);
        for (let d = 1; d <= deep && !choice; d++) {
          choice = layer.find((n) => n.total === target)?.first;
          if (choice || d === deep) break;
          layer = layer.slice(0, 300).flatMap((n) => all.filter((x) => !n.used.includes(x.id)).map((x) => ({ first: n.first, used: [...n.used, x.id], total: tdApply(x.tile, n.total!) }))).filter((n) => n.total !== null && n.total <= target);
        }
        if (!choice) {
          const steps = near.map((x) => ({ x, v: tdApply(x.tile, s.total) })).filter((n) => n.v !== null && n.v > s.total && n.v < target).sort((a, b) => b.v! - a.v!);
          choice = steps[0]?.x;
        }
      }
      if (choice) pending = { tick: t + wait, id: choice.id, col: choice.col };
      else next = t + 10;
    }
    const last = events[events.length - 1];
    s = g.step(s, last && last.t === t ? last : null);
    if (s.cleared >= stages.length && !finish) finish = s.clearTick;
    if (s.tick % TD_CHECKPOINT_INTERVAL === 0) cps.push(tenDropCheckpoint(s));
  }
  const score = g.score(s);
  const raw = appendClientCounters(encodeTenDropRun({ seed: p.seed, claimedScore: score, events, endTick: s.tick, checkpoints: cps as never }), arcadeCounters("tendrop", s as never, score));
  return { steps: [{ answer: raw, atMs: Math.round((finish || s.tick) / 0.06) }], timed: true };
}

export const OWN_PLAYERS: Readonly<Record<string, (p: P, rng: Rng, skill: Skill, limitMs: number) => Play>> = {
  gravity, queens, roundtrip, balltrack, commonground, truecolours, onematch, tightfit, landing, tubes, pipes, safe, rings, flow, lightup, chain, tendrop,
};
