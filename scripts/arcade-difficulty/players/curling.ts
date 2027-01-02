import { CURL_AIM, CURL_INPUT_TAP, CURL_INPUT_THROW, CURL_TRAVEL, curlCall, curlGoal, curlingStdParts, curlOnFrost, curlRunOutlook, curlSpot, curlThrowOutlook, CU, type CurlingState } from "../../../src/lib/arcade/curling";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import review from "../../ranked-review/players/curling";
import { gameOf, play } from "../bands";
import type { NoSkill } from "../noSkill";
import { personFor, type Player } from "../lib";

/** Seconds on the aim, centimetres the ghost stone is set out by, ticks the broom is late (frost is seen coming, so a practised
 * sweep is nearly on it), how often a stone's frost is left, and centimetres out the stop is judged by once past the frost (0: never looked at). */
const HOW = {
  beginner: { aimS: 16, out: 16, late: 30, leaves: 0.35, ring: 45 },
  good: { aimS: 13, out: 7, late: 12, leaves: 0.06, ring: 14 },
  master: { aimS: 10, out: 2, late: 4, leaves: 0.004, ring: 3 },
} as const;
interface Shot { sx: number; x: number; y: number; turn: number }

/**
 * Curl Champ: sets the ghost stone, pushes to the mark and sweeps the frost. A beginner does what the line at the top says,
 * down the middle; a good player weighs a few ways in; a master looks at many and sees how the stones would lie.
 */
export const player: Player = (p, strength, level) => {
  const game = gameOf(p);
  const h = personFor("curling", p.seed, strength);
  const how = HOW[strength];
  const sum = (s: CurlingState) => curlingStdParts(s)!.reduce((a, q) => a + q.points, 0);
  const run = (from: CurlingState, shot: Shot, t: number, late: number, leave: boolean, judge: number, log?: ArcadeInputEvent[]): CurlingState => {
    const call = curlCall(shot.sx, shot.x, shot.y, shot.turn);
    let s = from;
    // A stone that is meant to touch another is let run once it will (the line at the top says so), never swept on to its mark.
    const touches = judge > 0 && curlThrowOutlook(from, shot.sx, call.broomX, 0, call.weight, shot.turn).hit >= 0;
    let want = false, since = 0, short = false;
    for (;;) {
      let e: ArcadeInputEvent | null = null;
      if (s.phase === CURL_AIM && s.tick + 1 >= t && s.thrown === from.thrown) e = { t: s.tick + 1, k: CURL_INPUT_THROW, a: call.broomX, b: 0, c: call.weight * 2 + shot.turn, d: shot.sx };
      else if (s.phase === CURL_TRAVEL && s.live[s.active] && !leave && s.active >= s.theirs) {
        const k = s.active - s.theirs;
        const y = s.y[s.active]!;
        // Past the last frost a player who watches the ring sweeps on while the stone would stop short.
        if (judge > 0 && s.tick % 8 === 0) short = y / CU < (s.frost![k]?.at(-1)?.[1] ?? 1e9) && ((o) => o.y > shot.y + judge && !(touches && o.hit >= 0))(curlRunOutlook(s));
        const on = curlOnFrost(s, k, y) || short;
        if (on !== want) [want, since] = [on, s.tick];
        if (s.tick - since >= (on ? late : Math.min(late, 9)) && want !== s.sweep > 0) e = { t: s.tick + 1, k: CURL_INPUT_TAP, a: want ? 1 : 0, b: 0, c: 0, d: 0 };
      }
      if (e) log?.push(e);
      s = game.step(s, e);
      if (game.isOver(s) || (s.phase === CURL_AIM && s.thrown > from.thrown)) return s;
    }
  };
  const events: ArcadeInputEvent[] = [];
  let s = game.init(p.seed) as CurlingState;
  while (!game.isOver(s)) {
    if (s.phase !== CURL_AIM) {
      s = game.step(s, null);
      continue;
    }
    const goal = curlGoal(s);
    const called: Shot = goal.kind === "hit" ? { sx: 0, x: s.x[goal.red]! / CU, y: s.y[goal.red]! / CU - 150, turn: 0 } : { sx: 0, ...(s.rev >= 10 ? curlSpot(s) : { x: 0, y: 0 }), turn: h.int(0, 1) };
    let shot = called;
    if (strength !== "beginner") {
      const shots: Shot[] = [called];
      for (const sx of strength === "good" ? [0] : [-40, 0, 40])
        for (const turn of [0, 1]) for (const [x, y] of strength === "good" ? [[0, 0], [-20, 15], [20, 15]] : [[0, 0], [-25, 0], [25, 0], [0, 25], [0, -60], [0, -150]]) shots.push({ sx, x: x!, y: y!, turn });
      // A good player asks how the sheet would lie; a master also how it would lie a little either way, and throws the shot that forgives.
      const near = strength === "master" ? [[0, 0], [5, 4], [-5, -4]] : [[0, 0]];
      shot = shots[h.pick(shots.map((c) => near.reduce((n, [dx, dy]) => n + sum(run(s, { ...c, x: c.x + dx!, y: c.y + dy! }, s.tick + 1, 0, false, 0)), 0)))]!;
    }
    const t = s.tick + Math.max(30, Math.round(60 * how.aimS * (1 + 0.15 * h.normal())));
    const off = { ...shot, x: Math.round(shot.x + how.out * h.normal()), y: Math.round(shot.y + how.out * 1.3 * h.normal()) };
    s = run(s, off, t, Math.max(2, Math.round(how.late * (1 + 0.25 * h.normal()))), h.chance(how.leaves), how.ring ? Math.max(1, how.ring * (1 + 0.6 * h.normal()) * (level === "expert" ? 2.5 : 1)) : 0, events);
  }
  return play(p, { events: events.filter((e) => e.t <= s.tick) });
};

/** The ranked review's players who never move the gold stone: push to the mark from where it waits, and sweep by one rule or another. */
export const noSkill: NoSkill = Object.fromEntries(Object.entries(review.rules).filter(([name]) => name.startsWith("never aim")));
