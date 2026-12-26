/**
 * live-rally-check (live server, docs/live/server-plan.md section 4): Rally live's own rules, then the standard proof every
 * live game passes (live-field-prove.ts), then what a phone draws.
 *
 *  1. The match turned half way round is the same match, so neither end has an edge. First to five, 40 a point; the player who
 *     missed is served to with the clock running; level is a draw, but in a decider the next point wins.
 *  2. Two scripted players on lines from 10 to 240 ms: one record for both, the server and the replay; drops, restarts,
 *     leaving, no-shows, watching, tampering.
 *  3. The ball is drawn without the jumps a plain drawing has.
 *
 *   bun scripts/live-rally-check.ts
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP, fieldResult } from "../src/lib/live/field/game";
import { RALLY_LIVE_EXTRA_CAP, RALLY_LIVE_W, rallyLiveGame, rallyLiveTurn, rallyLiveWith, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { RALLY_LIVE_TUNING as T } from "../src/lib/live/games/rally/tuning";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim, simRandom } from "./live-field-sim";
import { RallyBot, type Skill } from "./live-rally-bot";

const check = checker("live-rally-check");
const drag = (t: number, a: number): ArcadeInputEvent => ({ t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
const FULL = T.seconds * 60;

/* 1. The rules. */

/** Both paddles following the ball (never the seats in `still`), on `game` until it ends. */
function local(seed: number, still: readonly number[], game = rallyLiveGame, decider = false, look?: (before: RallyLiveState, after: RallyLiveState, inputs: (ArcadeInputEvent | null)[]) => void): RallyLiveState {
  const below = simRandom(seed);
  let s = game.init(seed, { ...FIELD_SETUP, decider });
  while (!game.isOver(s)) {
    const inputs = [0, 1].map((seat) => {
      const r = below(71);
      return still.includes(seat) || r < 20 ? null : drag(s.tick + 1, Math.trunc(s.x / 256) + r - 45);
    });
    const after = game.step(s, inputs);
    look?.(s, after, inputs);
    s = after;
  }
  return s;
}
let turned = true;
let grew = true;
let reset = true;
let spun = 0;
for (let seed = 1; seed <= 12; seed++) {
  local(seed, [], rallyLiveGame, seed % 2 === 0, (before, after, inputs) => {
    const swapped = [inputs[1], inputs[0]].map((e) => (e ? drag(e.t, RALLY_LIVE_W - e.a) : null));
    turned &&= same(rallyLiveTurn(after), rallyLiveGame.step(rallyLiveTurn(before), swapped));
    if (after.spin) spun++;
    if (after.rally > before.rally) grew &&= after.speed > before.speed || after.speed === (after.tick > FULL ? RALLY_LIVE_EXTRA_CAP : T.capSpeed);
    if (after.points.join() !== before.points.join()) {
      const missed = after.points[0] > before.points[0] ? 1 : 0;
      reset &&= after.speed === T.startSpeed && after.serveTo === missed && after.serveAt === after.tick + T.serveTicks;
    }
  });
}
check(turned, "rules: every tick turned half way round, seats swapped, is the same tick of the turned match");
check(grew && reset, "rules: a return speeds the ball up to the cap; a point resets it and serves to the player who missed, on the running clock");
check(spun > 300, `rules: the matches above have spin in them (${spun} ticks)`);
const serves = Array.from({ length: 200 }, (_, seed) => rallyLiveGame.init(seed, FIELD_SETUP).serveTo).filter(Boolean).length;
check(serves > 70 && serves < 130, "rules: the first serve goes to either player as often");
for (const loser of [0, 1]) {
  const s = local(3, [loser]);
  const r = fieldResult(rallyLiveGame, s, []);
  check(r.winner === 1 - loser && r.points[1 - loser] === 5 && r.endTick < FULL, `rules: a player who stands still loses to five points, early (seat ${loser})`);
  check(rallyLiveGame.score(r, 1 - loser) === 200 && rallyLiveGame.score(r, loser) === 40 * r.points[loser]!, "rules: 40 a point, five are 200");
}
{
  const at = (points: [number, number], decider: number, tick = FULL) => ({ ...rallyLiveGame.init(1, FIELD_SETUP), tick, points, decider });
  check(rallyLiveGame.isOver(at([2, 2], 0)) && rallyLiveGame.standing(at([2, 2], 0)).winner === null, "rules: level at 60 seconds is a draw");
  check(rallyLiveGame.isOver(at([2, 3], 1)) && rallyLiveGame.standing(at([2, 3], 1)).winner === 1, "rules: ahead at 60 seconds wins, in a decider too");
  check(!rallyLiveGame.isOver(at([2, 2], 1)) && rallyLiveGame.isOver(at([3, 2], 1, FULL + 40)), "rules: level in a decider plays on, and the next point wins");
  // Players who never miss under the cap: in extra time the ball outruns them.
  const long = rallyLiveWith({ ...T, seconds: 2, capSpeed: 1500 });
  let decided = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const below = simRandom(seed);
    let s = long.init(seed, { ...FIELD_SETUP, decider: true });
    while (!long.isOver(s)) s = long.step(s, [0, 1].map((seat) => drag(s.tick + 1, s.paddle[seat]! + Math.max(-9, Math.min(9, Math.trunc(s.x / 256) + below(41) - 20 - s.paddle[seat]!)))));
    if (long.standing(s).winner !== null) decided++;
  }
  // A minute more can still end level between machines; that is a draw.
  check(decided >= 18, `rules: extra time nearly always decides even a match between players who never miss at the usual speed (${decided} of 20)`);
}

/* 2. The standard proof. */

const EVEN: Skill = { speed: 12, error: 58 };
await proveFieldGame(check, { game: rallyLiveGame, bot: (_, seed) => new RallyBot(seed, EVEN) });
{
  const setup = { ...FIELD_SETUP, decider: true };
  const line = { ms: 40, jitter: 10 };
  const short = { ...T, seconds: 3, winPoints: 9 };
  const game = rallyLiveWith(short);
  const r = await playSim({ game, bots: [new RallyBot(1, EVEN, short), new RallyBot(2, EVEN, short)], seed: 5, setup, links: [line, line] });
  proveMatch(check, "a drawn decider", game, setup, r);
  check(r.row.done!.result!.winner !== null && r.row.done!.result!.endTick > 180, "a drawn decider: played on past the time to a winner, online");
}

/* 3. The drawing, on lines that never stall: a stall longer than the server's delay moves the paddle itself, and no drawing hides it. */

const wins = { points: 0, matches: 0, draws: 0 };
for (const [rtt, jitter] of [[10, 1], [40, 5], [80, 10], [150, 20]] as const) {
  const sum = { drawn: 0, plain: 0, worst: 0, plainWorst: 0 };
  for (const seed of [11, 12, 13]) {
    const bots = [new RallyBot(seed, EVEN), new RallyBot(seed + 50, EVEN)] as const;
    const r = await playSim({ game: rallyLiveGame, bots, seed, links: [{ ms: rtt / 2, jitter }, { ms: rtt / 2, jitter }] });
    const { result } = r.row.done!;
    wins.points += result!.points[0]! + result!.points[1]!;
    wins.matches++;
    if (result!.winner === null) wins.draws++;
    for (const { jumps, camera, phone } of bots) {
      sum.drawn += jumps.drawn;
      sum.plain += jumps.plainDrawn;
      sum.worst = Math.max(sum.worst, jumps.worst);
      sum.plainWorst = Math.max(sum.plainWorst, jumps.plainWorst);
      const shown = camera.view(1_800_000_000_000)?.points;
      check(same(shown, [result!.points[phone.seat], result!.points[1 - phone.seat]]), `drawing: seat ${phone.seat} is shown the stored score at the end (${shown?.join("-")})`);
    }
  }
  check.note(`round trip ${String(rtt).padStart(3)} ms: ball jumps drawn in 3 matches, both phones: ${sum.drawn} (worst ${Math.round(sum.worst)} px); without the camera ${sum.plain} (worst ${Math.round(sum.plainWorst)} px)`);
  check(sum.drawn * 2 < sum.plain && sum.worst * 2 < sum.plainWorst, `drawing: at ${rtt} ms the camera at least halves the ball's jumps (${JSON.stringify(sum)})`);
}
check.note(`even scripted players: ${(wins.points / wins.matches).toFixed(1)} points a match, ${wins.draws} of ${wins.matches} drawn`);
check.report();
