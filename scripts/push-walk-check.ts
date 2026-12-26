/**
 * push-walk-check: Heave on pushRev 6 (26 Dec 2026, puzzlesB.ts, docs/gameplay/games/push.md): a tap walks there.
 *
 *  1. Every board that can be dealt, played by taps and swipes: each walk the shortest way round, logged as plain steps;
 *     200 through the server's replay in a room and in practice inside the full-speed time, in par; an ordinary person's
 *     pace (PUSH_WALK_PACE) finishes inside the level's clock.
 *  2. The route: shortest by an independent search, never through a wall, a crate or a shut shutter, through an open one;
 *     no way there is no route.
 *  3. Undo takes back the last push with the walking after it, for one move; with no push on the board it does nothing.
 *  4. Rooms deal pushRev 5's proved boards by the same seed on the level's clock; the route stays on the server; the help
 *     says how it is played.
 */
import { decodePushSolution, encodePushLog, gateOpen, movePusher, pushShutters, pushStep, walkRoute, type PushLogStep, type PushState } from "../src/lib/duel/push";
import { replayPushAnswer } from "../src/lib/duel/pushAnswer";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { PUSH_PLATE_BANK } from "../src/lib/duel/pushPlateBank.server";
import { readPlateBoard } from "../src/lib/duel/pushPlates.server";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import { puzzleTimeLimitMs } from "../src/lib/duel/registry";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PushPuzzleData, SlideDir } from "../src/lib/duel/types";
import { PUSH_PLATE_FULL_BY_S, PUSH_WALK_CLOCK_S, PUSH_WALK_PACE } from "../src/lib/levels/pattern/push.levels";
import { checker, DEC22_LEVELS, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("push-walk-check");
const DIRS: SlideDir[] = ["U", "D", "L", "R"], BACK: Record<string, SlideDir> = { U: "D", D: "U", L: "R", R: "L" };
/** A quick player who knows the way: ms to read the room, for each tapped walk, each push and each new line of pushes. */
const QUICK = { readMs: 6_000, walkMs: 350, pushMs: 180, lineUpMs: 700 };

/** Every square the worker can walk to and how far it is, by spreading out one step at a time (nothing shared with walkRoute). */
function reach(p: PushPuzzleData, s: PushState): Map<number, number> {
  const seen = new Map([[s.pusher, 0]]), g = pushShutters(p)!;
  for (let far = 0, more = true; more; far++) {
    more = false;
    for (const [cell, d] of [...seen]) if (d === far) for (const dir of DIRS) {
      const r = movePusher({ pusher: cell, crates: s.crates }, dir, new Set(p.walls), g);
      if (r.moved && !r.pushed && !seen.has(r.state.pusher)) { seen.set(r.state.pusher, far + 1); more = true; }
    }
  }
  return seen;
}

/** The stored pushes played with a tap for each walk: the log, how many taps, how many lines of pushes. */
function tapped(p: PushPuzzleData): { log: PushLogStep[]; taps: number; lines: number; pushes: number; shortest: boolean } | null {
  const g = pushShutters(p)!, walls = new Set(p.walls), log: PushLogStep[] = [];
  let s: PushState = { pusher: p.pusher, crates: [...p.crates] }, taps = 0, lines = 0, last = "", shortest = true;
  const solution = decodePushSolution(p.solution!);
  for (const m of solution) {
    const behind = pushStep(m.cell, BACK[m.dir]!)!, route = walkRoute(s, behind, p.walls, g);
    if (!route) return null;
    if (route.length) { taps++; if (route.length !== reach(p, s).get(behind)) shortest = false; }
    for (const [i, d] of [...route, m.dir].entries()) {
      const r = movePusher(s, d, walls, g);
      if (!r.moved || r.pushed !== (i === route.length)) return null;
      s = r.state;
    }
    log.push(...route, m.dir);
    if (route.length || m.dir !== last) lines++;
    last = m.dir;
  }
  return { log, taps, lines, pushes: solution.length, shortest };
}
const paced = (t: { taps: number; lines: number; pushes: number }, k: typeof QUICK | typeof PUSH_WALK_PACE) => k.readMs + t.taps * k.walkMs + t.pushes * k.pushMs + t.lines * k.lineUpMs;

for (const level of DEC22_LEVELS) {
  const bank = PUSH_PLATE_BANK[level], base = roomDeal("push", level, 1) as PushPuzzleData, clock = PUSH_WALK_CLOCK_S[level] * 1000;
  let short = 0, room = 0, practice = 0, par = 0, ordinary = 0;
  const quick: number[] = [], slow: number[] = [], taps: number[] = [];
  for (const entry of bank) {
    const p: PushPuzzleData = { ...base, ...readPlateBoard(entry) }, t = tapped(p);
    if (!t) continue;
    if (t.shortest) short++;
    const answer = encodePushLog(t.log), at = paced(t, QUICK), then = paced(t, PUSH_WALK_PACE), r = roomGrade(p, answer, at);
    if (is200(r)) room++;
    if (is200(practiceGrade(p, answer, at))) practice++;
    if (r.extra?.["movesCounted"] === p.par) par++;
    if (then < clock && roomGrade(p, answer, then).isCorrect) ordinary++;
    quick.push(at);
    slow.push(then);
    taps.push(t.taps);
  }
  const n = bank.length, sec = (x: number[], q: number) => ([...x].sort((a, b) => a - b)[Math.floor((x.length - 1) * q)]! / 1000).toFixed(1);
  c.ok(short === n, `${level}: on ${short} of ${n} boards par's route is played by taps and swipes, every walk the shortest there is (${sec(taps.map((x) => x * 1000), 0.5).replace(".0", "")} taps on the middle board)`);
  c.ok(room === n && practice === n && par === n, `${level}: ${room} of ${n} score 200 in a room and ${practice} in practice, in par (${sec(quick, 0.5)} s, slowest ${sec(quick, 1)} s, full by ${PUSH_PLATE_FULL_BY_S} s)`);
  c.ok(ordinary === n, `${level}: at an ordinary pace ${ordinary} of ${n} finish inside ${clock / 1000} s (${sec(slow, 0.5)} s, slowest ${sec(slow, 1)} s)`);
  c.ok(base.pushRev === 6 && base.timeLimitMs === clock && puzzleTimeLimitMs(base) === clock && clock <= 120_000, `${level}: the round runs ${clock / 1000} s`);
}

/* The route, from every square to every square, at several moments of real rounds. */
{
  let asked = 0, right = 0, legal = 0, shut = 0, through = 0;
  for (const level of DEC22_LEVELS) for (let seed = 1; seed <= 4; seed++) {
    const p = roomDeal("push", level, seed) as PushPuzzleData, g = pushShutters(p)!, walls = new Set(p.walls), full = tapped(p)!.log;
    for (const part of [0, 0.4, 0.8]) {
      const s = replayPushAnswer(p, encodePushLog(full.slice(0, Math.floor(full.length * part)))).state, far = reach(p, s);
      for (let cell = 0; cell < 81; cell++) {
        const route = walkRoute(s, cell, p.walls, g);
        asked++;
        if ((route?.length ?? -1) === (far.get(cell) ?? -1)) right++;
        let at = s, ok = true;
        for (const d of route ?? []) { const r = movePusher(at, d, walls, g); ok &&= r.moved && !r.pushed; at = r.state; }
        if (ok && (!route || at.pusher === cell)) legal++;
        for (const gate of p.gates!) if (cell === gate.cell) { if (gateOpen(gate, s.crates, g.gold)) through += route ? 1 : 0; else shut += route ? 1 : 0; }
      }
    }
  }
  c.ok(right === asked && legal === asked, `${right} of ${asked} asks give the shortest way or none, and ${legal} never push or meet a wall`);
  c.ok(shut === 0 && through > 0, `a walk goes through an open shutter (${through}) and never a shut one`);
}

/* Undo. */
const p = roomDeal("push", "normal", 11) as PushPuzzleData, route = tapped(p)!.log;
const play = (steps: readonly PushLogStep[], q = p) => replayPushAnswer(q, encodePushLog(steps));
{
  const g = pushShutters(p)!, first = route.findIndex((_, i) => play(route.slice(0, i + 1)).pushes === 1), lead = route.slice(0, first + 1), before = play(route.slice(0, first));
  const pushed = play(lead), spot = [...reach(p, pushed.state)].sort((a, b) => b[1] - a[1])[0]![0], away = walkRoute(pushed.state, spot, p.walls, g)!;
  c.ok(away.length > 1, `there is somewhere to walk after the first push (${away.length} squares)`);
  const back = play([...lead, ...away, "Z"]);
  c.ok(JSON.stringify(back.state) === JSON.stringify(before.state) && back.undos === 1 && back.counted === 1, "one Undo takes back the push and the walking after it, for one move");
  c.ok(play([...route.slice(0, first), "Z", "Z"]).undos === 0 && JSON.stringify(play([...route.slice(0, first), "Z"]).state) === JSON.stringify(before.state), "with no push on the board Undo does nothing and costs nothing");
  c.ok(play([...lead, ...away, "Z", "Z"]).counted === 1, "a second Undo with nothing left to take back is free too");
  c.ok(play([...lead, "Z", ...route.slice(first)]).solved && play([...lead, "Z", ...route.slice(first)]).counted === p.par! + 1, "a push undone and made again ends one over par");
  c.ok(play([...lead, ...away, "X"]).counted === 1 && play([...lead, ...away, "X"]).state.pusher === p.pusher, "Reset starts the room again and keeps the count");
  const wander: PushLogStep[] = [];
  for (let i = 0; i < 60; i++) wander.push(...away, ...[...away].reverse().map((d) => BACK[d]!));
  const long = play([...lead, ...wander, ...route.slice(first + 1)]);
  c.ok(long.solved && long.counted === p.par, "walking is free, however much of it there is");
  const old = { ...p, pushRev: 5 };
  c.ok(play([...lead, ...away, "Z"], old).moves === lead.length + away.length - 1, "on pushRev 5 the same Undo still takes back one step");
  const g1 = roomGrade(p, encodePushLog([...lead, "Z", ...route.slice(first)]), 30_000);
  c.ok(g1.isCorrect && g1.score < 200 && Math.abs(partsOf(g1).efficiency! - (20 - 20 / p.par!)) <= 1, `one over par takes its share of the 20 (${partsOf(g1).efficiency})`);
  c.ok(roomGrade(p, "", 90_000).score === 0, "an untouched round scores 0");
}

/* The deal and the words. */
for (const level of DEC22_LEVELS) {
  const now = roomDeal("push", level, 77) as PushPuzzleData, before = pinPrePuzzlesB(true), old = roomDeal("push", level, 77) as PushPuzzleData;
  pinPrePuzzlesB(before);
  const { pushRev: a, timeLimitMs: _t, ...rest } = now, { pushRev: b, ...was } = old;
  c.ok(a === 6 && b === 5 && JSON.stringify(rest) === JSON.stringify(was), `${level}: a room's seed still picks the same proved board`);
  const { pub } = splitPuzzle(now) as unknown as { pub: PushPuzzleData };
  c.ok(pub.solution === undefined && pub.minPushes === undefined && pub.par === now.par, `${level}: par is sent, the route stays on the server`);
}
{
  const how = PUZZLE_INSTRUCTIONS.push.how.map((h) => `${h.action} ${h.detail ?? ""}`).join(" ");
  c.ok(how.includes("Tap a square to walk there. Swipe to push") && how.includes("takes back your last push, with any walking since"), "the help says a tap walks, a swipe pushes and what Undo takes back");
}
c.done();
