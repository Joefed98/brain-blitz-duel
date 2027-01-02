/**
 * live-puck-rush-check (live server, docs/live/puck-rush.md): Puck Rush live's own rules, then the standard proof every live
 * game passes (live-field-prove.ts), then ten matches through the server, then what a phone draws.
 *
 *  1. The match turned half way round is the same match, so neither end has an edge. A strike is solo Puck Rush's, tick for
 *     tick. The puck stays on the table and out of the sticks, and only the player whose half it is in can touch it. Goals,
 *     serves, a held puck, the buzzer, a decider, and a score of 0 to 200.
 *  2. Two scripted players on lines from 10 to 240 ms: one record for both, the server and the replay; drops, restarts,
 *     leaving, no-shows, watching, tampering.
 *  3. Ten matches: both players and the server hold one stored result each time, and it replays from the seed.
 *  4. The puck is drawn without the jumps a plain drawing has.
 *  5. The switch is off, and nothing in the app imports the game.
 *
 *   bun scripts/live-puck-rush-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LIVE_PUCK_RUSH_ENABLED } from "../src/config/livePuckRushConfig";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { PR3_TRIAL, PR_HL, PR_HW, PR_INPUT_STICK, PR_LIVE, PR_PR, PR_READY, PR_U, prInit, prStep, type PrState } from "../src/lib/arcade/puckrush";
import {
  PUCK_RUSH_LIVE_GOAL, PUCK_RUSH_LIVE_INPUT, PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_REACH, PUCK_RUSH_LIVE_SERVE,
  puckRushLiveGame as game, puckRushLiveMouth, puckRushLiveReach, puckRushLiveTurn, puckRushLiveWith, type PuckRushLiveState,
} from "../src/lib/live/games/puckrush/game";
import { PUCK_RUSH_LIVE_TUNING as T } from "../src/lib/live/games/puckrush/tuning";
import { FIELD_SETUP } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim, simRandom } from "./live-field-sim";
import { PuckRushBot } from "./live-puck-rush-bot";

const check = checker("live-puck-rush-check");
const S = puckRushLiveReach(T);
const MOUTH = puckRushLiveMouth(T);
const FULL = T.seconds * 60;

type Input = ArcadeInputEvent | null;
const to = (t: number, a: number, b: number, c = 1): ArcadeInputEvent => ({ t, k: PUCK_RUSH_LIVE_INPUT, a: Math.trunc(a), b: Math.trunc(b), c, d: 0 });
const seen = (s: PuckRushLiveState, seat: number): PuckRushLiveState => (seat ? puckRushLiveTurn(s) : s);

/** Two rough thumbs swiping at the puck: strikes, saves, rails, squeezes and goals at both ends. */
function rough(seed: number, look?: (before: PuckRushLiveState, after: PuckRushLiveState, inputs: Input[]) => void): PuckRushLiveState {
  let s = game.init(seed, { ...FIELD_SETUP, decider: seed % 2 === 0 });
  const below = simRandom(seed);
  while (!game.isOver(s)) {
    const inputs = [0, 1].map((seat): Input => {
      const p = seen(s, seat);
      const [skip, across, up, back, lift] = [below(3), below(6000) - 3000, below(2), below(6000), below(20)];
      return skip === 0 ? null : to(s.tick + 1, p.x + across, p.y < 0 ? p.y + (up ? 4000 : -4500) : S.low + back, lift ? 1 : 0);
    });
    const after = game.step(s, inputs);
    look?.(s, after, inputs);
    s = after;
  }
  return s;
}

/** A state in play with the puck and seat 0's stick where asked. */
function put(p: Partial<Pick<PuckRushLiveState, "x" | "y" | "vx" | "vy">>, stick: [number, number] = [0, S.low]): PuckRushLiveState {
  const s = game.init(1, FIELD_SETUP);
  const k = { ...s.sticks[0], x: stick[0], y: stick[1], tx: stick[0], ty: stick[1] };
  const side = (p.y ?? 0) < 0 ? 0 : 1;
  return { ...s, tick: 100, phase: PUCK_RUSH_LIVE_PLAY, until: 0, since: 100, x: 0, y: 0, vx: 0, vy: 0, ...p, side, sticks: [k, { ...s.sticks[1], x: S.x, y: S.low }] };
}
const run = (s: PuckRushLiveState, ticks: number): PuckRushLiveState => {
  for (let i = 0; i < ticks; i++) s = game.step(s, [null, null]);
  return s;
};

/* 1. The rules. */

let turned = true;
let whole = true;
let inside = true;
let apart = true;
let halves = true;
let capped = true;
let theirs = true;
let both = 0;
let strikes = 0;
const wins = [0, 0];
for (let seed = 1; seed <= 40; seed++) {
  const end = rough(seed, (before, after, inputs) => {
    turned &&= same(puckRushLiveTurn(after), game.step(puckRushLiveTurn(before), [inputs[1]!, inputs[0]!]));
    whole &&= game.sums(after).every((n) => Number.isInteger(n) && Math.abs(n) <= 0xffffffff);
    inside &&= Math.abs(after.x) <= PR_HW - PR_PR && (Math.abs(after.y) <= PR_HL - PR_PR || Math.abs(after.x) < MOUTH);
    capped &&= Math.hypot(after.vx, after.vy) <= T.puckMax * PR_U + 1;
    for (const seat of [0, 1] as const) {
      const [k, was, p] = [after.sticks[seat], before.sticks[seat], seen(after, seat)];
      halves &&= Math.abs(k.x) <= S.x && k.y >= S.low && k.y <= S.high;
      capped &&= Math.hypot(k.x - was.x, k.y - was.y) <= T.stickMax * PR_U + 3 || before.phase !== PUCK_RUSH_LIVE_PLAY || after.hits[seat] > before.hits[seat] || Math.hypot(p.x - k.x, p.y - k.y) < PUCK_RUSH_LIVE_REACH + 8;
      if (after.phase === PUCK_RUSH_LIVE_PLAY) apart &&= Math.hypot(p.x - k.x, p.y - k.y) >= PUCK_RUSH_LIVE_REACH - 3;
      const struck = after.hits[seat] > before.hits[seat];
      if (struck) strikes++;
      // Its own half at the start of the tick, or the puck came over halfway within it.
      if (struck) theirs &&= seen(before, seat).y <= T.puckMax * PR_U + PR_PR;
    }
    if (after.hits[0] > before.hits[0] && after.hits[1] > before.hits[1]) both++;
  });
  const { winner } = game.standing(end);
  if (winner !== null) wins[winner]!++;
  if (seed <= 10) check(same(end, rough(seed)), `game: seed ${seed} played twice is the same match`);
}
check(turned, "game: every tick turned half way round, seats swapped, is the same tick of the turned match");
check(whole, "game: every number that decides play is whole");
check(inside, "game: the puck never leaves the table but through a goal");
check(apart, "game: the puck is never inside a stick");
check(halves && 2 * PUCK_RUSH_LIVE_REACH <= -2 * S.high, "game: a stick never leaves its half, and stops where both can't reach one puck");
check(theirs, "game: a puck is only ever struck by the player whose half it is in");
check(capped, "game: the stick and the puck keep to their top speeds");
check(strikes > 1000 && wins[0]! > 8 && wins[1]! > 8, `game: the matches above are real ones (${strikes} strikes, ${wins.join(" and ")} won, ${both} ticks with both striking)`);
const first = Array.from({ length: 200 }, (_, seed) => game.init(seed, FIELD_SETUP).serveTo).filter(Boolean).length;
check(first > 70 && first < 130, `game: the first puck goes to either player as often (${first} of 200)`);

// The strike is solo's: the same thumb on the same resting puck, tick for tick. Only while the numbers both share are equal.
const solo = PR3_TRIAL;
if (Math.round(T.stickMax * PR_U) === solo.stickMax && T.bounce === solo.bounce && T.drag === solo.drag) {
  for (const [dx, dy, speed] of [[0, 1, 0.05], [0.4, 1, 0.045], [-0.7, 1, 0.055], [1.4, 1, 0.04]] as const) {
    const [x, y] = [Math.round(-0.1 * PR_U), Math.round(-0.9 * PR_U)];
    const n = Math.hypot(dx, dy);
    const from: [number, number] = [Math.round(x - (dx / n) * 0.5 * PR_U), Math.round(y - (dy / n) * 0.5 * PR_U)];
    let live: PuckRushLiveState = put({ x, y }, from);
    let old: PrState = { ...prInit(1, "easy", 3), tick: 100, phase: PR_READY, readyTick: 80, phaseTick: 80, x, y, mx: from[0], my: from[1], tx: from[0], ty: from[1], reads: new Array<number>(64).fill(0) };
    let equal = true;
    let ticks = 0;
    for (let i = 1; i <= 60 && old.y < 1.2 * PR_U && (old.phase === PR_READY || old.phase === PR_LIVE); i++) {
      const go = Math.min(9, i) * speed * PR_U;
      const [a, b] = [Math.trunc(from[0] + (dx / n) * go), Math.min(solo.stickHigh, S.high, Math.trunc(from[1] + (dy / n) * go))];
      live = game.step(live, [to(live.tick + 1, a, b), null]);
      old = prStep(old, { t: old.tick + 1, k: PR_INPUT_STICK, a, b, c: 1, d: 0 });
      equal &&= same([live.x, live.y, live.vx, live.vy, live.sticks[0].x, live.sticks[0].y], [old.x, old.y, old.vx, old.vy, old.mx, old.my]);
      ticks++;
    }
    check(equal && live.hits[0] > 0 && ticks > 10, `strike: exactly solo Puck Rush's, tick for tick, along (${dx}, ${dy}) (${ticks} ticks, ${live.hits[0]} hits)`);
  }
}

// The goals, the serve and the ends.
const rush = Math.trunc(T.puckMax * PR_U * 0.9);
const inOwn = run(put({ x: 0, y: Math.trunc(-1.3 * PR_U), vy: -rush }, [S.x, S.high]), 12);
check(inOwn.goals.join() === "0,1" && inOwn.phase === PUCK_RUSH_LIVE_GOAL && inOwn.serveTo === 0, "goal: a puck over seat 0's line is seat 1's goal, and seat 0's puck next");
check(run(put({ x: 0, y: Math.trunc(1.3 * PR_U), vy: rush }), 12).goals.join() === "1,0", "goal: and at the other end, seat 0's");
const landed = run(inOwn, T.goalTicks + T.serveTicks);
check(landed.phase === PUCK_RUSH_LIVE_PLAY && landed.y < 0 && landed.vx === 0 && landed.vy === 0, "serve: the next puck lands, still, in the half of the player who conceded");
check(run(put({ x: MOUTH + 400, y: Math.trunc(1.3 * PR_U), vy: rush }), 12).goals.join() === "0,0", "goal: beside the goal the puck comes back off the rail");
check(run(put({ x: 0, y: Math.trunc(-1.2 * PR_U), vy: -rush }, [0, S.low]), 30).goals.join() === "0,0", "save: a stick in the way stops it");

// A held puck, and a player who does nothing.
const holdAt = put({ x: 0, y: Math.trunc(-1.2 * PR_U) }, [S.x, S.low]);
const held = run(holdAt, T.holdTicks - 1);
const given = run(held, 1);
check(held.phase === PUCK_RUSH_LIVE_PLAY && given.phase === PUCK_RUSH_LIVE_SERVE && given.serveTo === 1 && given.y > 0, `hold: a puck kept ${T.holdTicks} ticks in one half goes to the other player, and not a tick sooner`);
const idle = run(game.init(5, FIELD_SETUP), FULL + 10);
check(idle.tick === FULL && game.standing(idle).winner === null, "end: two players who do nothing draw at the buzzer");

const last = { ...game.init(1, FIELD_SETUP), tick: FULL };
check(game.isOver(last) && game.standing({ ...last, goals: [2, 3] }).winner === 1 && game.standing({ ...last, goals: [3, 2] }).winner === 0, "end: ahead at the buzzer wins");
const target = game.step({ ...put({ x: 0, y: PR_HL - 100, vy: rush }), goals: [T.winGoals - 1, T.winGoals - 1] }, [null, null]);
check(game.isOver(target) && game.standing(target).winner === 0 && target.tick < FULL, `end: goal number ${T.winGoals} wins at once`);
const at = (goals: [number, number], decider: number, tick = FULL): PuckRushLiveState => ({ ...game.init(1, FIELD_SETUP), tick, goals, decider });
check(!game.isOver(at([2, 2], 1)) && game.isOver(at([3, 2], 1, FULL + 40)) && game.isOver(at([2, 3], 1)), "end: level in a decider plays on, and the next goal wins; ahead at the buzzer wins there too");
check(game.isOver(at([2, 2], 1, FULL + T.extraSeconds * 60)) && game.runTicks === FULL + T.extraSeconds * 60, "end: a decider still level after its extra time ends as a draw");
const scores = Array.from({ length: 30 }, (_, goals) => game.score({ points: [goals, 0], winner: 0, endTick: 1, left: [] }, 0));
check(Math.max(...scores) === 200 && scores[0] === 0 && scores[T.winGoals] === 200 && scores.every((n, i) => Number.isInteger(n) && n >= (scores[i - 1] ?? 0)), "score: 0 to 200, never more, the target exactly 200");

/* 2. The standard proof. */

const line = (ms: number, jitter: number) => ({ ms, jitter });
await proveFieldGame(check, { game, bot: (_, seed) => new PuckRushBot(seed) });
{
  const short = { ...T, seconds: 2 };
  const quick = puckRushLiveWith(short);
  const setup = { ...FIELD_SETUP, decider: true };
  const r = await playSim({ game: quick, bots: [new PuckRushBot(1, undefined, short), new PuckRushBot(2, undefined, short)], seed: 1, setup, links: [line(40, 10), line(40, 10)] });
  proveMatch(check, "a drawn decider", quick, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 120 && r.row.done!.result!.points.join("") !== "00", "a drawn decider: played on past the time to a goal, online");
}

/* 3 and 4. Ten matches, and the drawing, on lines that never stall. */

const sum = { drawn: 0, plain: 0, worst: 0, plainWorst: 0, stick: 0 };
const strikesLate: number[] = [];
const wins10 = { goals: 0, draws: 0, early: 0 };
const LINES = [[10, 1], [40, 5], [80, 10], [150, 20]] as const;
for (let n = 1; n <= 10; n++) {
  const [rtt, jitter] = LINES[n % LINES.length]!;
  const bots = [new PuckRushBot(n), new PuckRushBot(n + 50)] as const;
  const r = await playSim({ game, bots, seed: 100 + n, links: [line(rtt / 2, jitter), line(rtt / 2, jitter)] });
  proveMatch(check, `match ${n} of 10 (${rtt} ms)`, game, FIELD_SETUP, r);
  const { record, result } = r.row.done!;
  // As a grader would: the record found by its stamp and played again from the seed, nothing else.
  const stored = fieldGameFor("puckrushlive", 1)!;
  check(same(replayFieldRecord(stored, 100 + n, FIELD_SETUP, record!).result, result) && bots.every((b) => b.phone.done!.record === record), `match ${n} of 10: one stored result, ${result!.points.join("-")}, on both phones, the server and the replay`);
  wins10.goals += result!.points[0]! + result!.points[1]!;
  if (result!.winner === null) wins10.draws++;
  if (result!.endTick < FULL) wins10.early++;
  for (const { jumps, camera, phone, strikes: late } of bots) {
    sum.drawn += jumps.drawn;
    sum.plain += jumps.plainDrawn;
    sum.stick += jumps.stick;
    sum.worst = Math.max(sum.worst, jumps.worst);
    sum.plainWorst = Math.max(sum.plainWorst, jumps.plainWorst);
    strikesLate.push(...late);
    const shown = camera.view(1_800_000_000_000)?.points;
    check(same(shown, [result!.points[phone.seat], result!.points[1 - phone.seat]]), `drawing: match ${n}, seat ${phone.seat} is shown the stored score at the end (${shown?.join("-")})`);
  }
}
strikesLate.sort((a, b) => a - b);
const midStrike = strikesLate[strikesLate.length >> 1] ?? 99;
check(sum.drawn * 5 < sum.plain && sum.worst * 2 < sum.plainWorst, `drawing: the camera removes at least four in five of the puck's jumps, and halves the worst (${JSON.stringify(sum)})`);
check(strikesLate.length > 50 && midStrike < 1, `drawing: at half or more of a player's own hard strikes the puck is drawn where it is, not late (${midStrike.toFixed(2)} ticks)`);
check.note(`ten matches: ${(wins10.goals / 10).toFixed(1)} goals a match, ${wins10.draws} drawn, ${wins10.early} won before the buzzer`);
check.note(`puck jumps drawn, both phones: ${sum.drawn} (worst ${sum.worst.toFixed(2)} table units); without the camera ${sum.plain} (worst ${sum.plainWorst.toFixed(2)}); the other stick's ${sum.stick}`);
check.note(`${strikesLate.length} hard strikes: the puck drawn ${midStrike.toFixed(1)} ticks late in the middle, ${strikesLate[Math.floor(strikesLate.length * 0.95)]?.toFixed(1)} at the 95th per cent`);

/* 5. Off. */

const SRC = join(import.meta.dir, "../src");
check(LIVE_PUCK_RUSH_ENABLED === false, "switch: Puck Rush live's own is off");
const users = readdirSync(SRC, { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("lib/live/games/puckrush/") && f !== "lib/live/field/games.ts" && f !== "config/livePuckRushConfig.ts")
  .filter((f) => /games\/puckrush\/|livePuckRushConfig/.test(readFileSync(join(SRC, f), "utf8")));
check(same([...users].sort(), ["lib/fx/gameSounds.ts", "lib/live/match/gate.ts", "lib/live/match/screens.ts", "lib/live/match/tvGames.ts"]), `switch: only the lists that read its switch or load its screens, and its sounds, name Puck Rush live (${users.join(", ")})`);
check.report();
