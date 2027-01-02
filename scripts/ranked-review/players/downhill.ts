/** Downhill (downhillRev 5 and 6): the rebuild's own three computer skiers (scripts/downhill-race-players.ts), and one-rule skiers of this review's own. */
import { DR_MS, downhillRaceDeal, type SkiBody } from "../../../src/lib/arcade/downhillRace";
import { playRun, PLAYERS } from "../../downhill-race-players";
import { eventsOf, fromEvents, type Level, type Players, type Who } from "../lib";
import { endOf, live } from "../sports-kit";

const facts = (s: any) => ({ home: s.ski.y >= s.plan.finish * 256 ? 1 : 0, missed: s.ski.missed, falls: s.ski.falls, skids: s.ski.skids, pushes: s.ski.full, seconds: Math.round(s.tick / 60) });
const ski = (who: keyof typeof PLAYERS): Who => (puzzle, rng, level: Level) => {
  const run = playRun(downhillRaceDeal(puzzle.seed, level, puzzle.downhillRev), PLAYERS[who], rng.int(1, 1e6));
  const out = fromEvents(puzzle, run.events);
  return { ...out, facts: facts(endOf(puzzle, eventsOf(out.answer).events)) };
};
/** A thumb with one idea: point at the next gate (or not), push on a beat (or not), stay tucked (or not). */
const one = (o: { steer?: number; push?: boolean; tuck?: boolean }) => live(() => {
  let sent = 0;
  return (t, s: any) => {
    const q = s.ski as SkiBody;
    if (o.push && !o.tuck && q.v < 9 * DR_MS) { if (!q.down && q.since >= 45) return { t, k: 10, a: 2, b: 0, c: 0, d: 0 }; if (q.down && q.since >= 8) return { t, k: 10, a: 3, b: 0, c: 0, d: 0 }; }
    else if (o.tuck && !q.down && t > 5) return { t, k: 10, a: 2, b: 0, c: 0, d: 0 };
    else if (!o.tuck && q.down) return { t, k: 10, a: 3, b: 0, c: 0, d: 0 };
    if (!o.steer || t % 8) return null;
    let i = q.next;
    const gates = s.plan.race.gates;
    while (gates[i] && gates[i].way && gates[i].way !== (q.way || 2)) i++;
    const g = gates[i];
    if (!g) return null;
    const want = Math.atan2(g.x - q.x / 256, Math.max(60, g.y - q.y / 256)), lean = Math.max(-o.steer, Math.min(o.steer, Math.round((want - q.th / 65536) * 90)));
    if (lean === sent) return null;
    sent = lean;
    return { t, k: 7, a: lean, b: 0, c: 0, d: 0 };
  };
}, facts);
export default {
  beginner: ski("beginner"),
  good: ski("good"),
  master: ski("master"),
  rules: {
    "never touch it": one({}),
    "push in rhythm, never steer": one({ push: true }),
    "push, then point at the next gate": one({ push: true, steer: 40 }),
    "push, then point at the next gate, tucked all the way": one({ push: true, tuck: true, steer: 40 }),
  },
  about: "The rebuild's own computer skiers. Beginner: looks 1.3 s ahead, slow and uneven pushes, hands about 0.08 s out, always takes the long way round the trees, never tucks. Good: 1.6 s, tucks, 0.06 s. Master: 2.4 s, 0.02 s, leans into the poles and takes the chute.",
} satisfies Players;
