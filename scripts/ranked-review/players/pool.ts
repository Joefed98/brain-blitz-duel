/** Cue Ball (poolRev 9). Aim is judged off the drawn object-ball line, as a person judges it, so its error grows with the throw and with how little the level draws. */
import { POOL_AIM, POOL_CUE, poolBallRUnits, poolPreviewFor, poolNeedFor, type PoolState } from "../../../src/lib/arcade/pool";
import { candidates, goodShots, NO_SPIN, powerFor, shotFor, shotParts, type Candidate, type Shot } from "../../pool-oracle";
import { gauss, live } from "../sports-kit";
import type { Players, Rng, Level } from "../lib";

const SEE = { long: 0.6, normal: 1, short: 1.5, ghost: 2.5 } as const;
interface Skill { obj: number; finger: number; power: number; think: number; plan: "near" | "easy" | "leave" }
const SKILL: Record<string, Skill> = {
  beginner: { obj: 5, finger: 0.25, power: 0.18, think: 6.5, plan: "near" },
  good: { obj: 2, finger: 0.1, power: 0.09, think: 4.2, plan: "easy" },
  master: { obj: 0.7, finger: 0.05, power: 0.04, think: 3, plan: "leave" },
};
function player(decide: (s: PoolState, rng: Rng, level: Level) => Shot, think: (rng: Rng) => number) {
  return live((_p, rng, level) => {
    let planned = -1, at = 0, shot: Shot | null = null;
    return (t, s: PoolState) => {
      if (s.phase !== POOL_AIM) return null;
      if (planned !== s.shots) { planned = s.shots; shot = decide(s, rng, level); at = t + Math.round(think(rng) * 60); }
      return t >= at && shot ? ((at = Infinity), { t, k: 1, ...shot }) : null;
    };
  }, (s: PoolState) => ({ shots: s.shots, pots: s.spotsDown, positions: s.positions ?? 0, fouls: s.fouls, scratches: s.scratches, black: s.black === 1 ? 1 : 0, seconds: Math.round(s.tick / 60) }));
}
const nearest = (s: PoolState) => {
  const cue = s.balls.find((b) => b.id === POOL_CUE)!, left = s.balls.some((b) => !b.down && b.id >= 1 && b.id <= 7);
  const mine = s.balls.filter((b) => !b.down && (left ? b.id >= 1 && b.id <= 7 : b.id === 8));
  const t = mine.sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y))[0]!;
  return { angle: Math.atan2(t.y - cue.y, t.x - cue.x), d: Math.hypot(t.x - cue.x, t.y - cue.y) / 256 };
};
const skilled = (k: Skill) => player((s, rng, level) => {
  const rev = s.rev, blackAt = 7 - poolNeedFor(rev, s.level), see = SEE[poolPreviewFor(rev, level)];
  const err = (c: { cueDist: number }) => ((gauss(rng) * k.obj * see * ((2 * poolBallRUnits(rev)) / 256)) / Math.max(20, c.cueDist) + gauss(rng) * k.finger) * (Math.PI / 180);
  const pw = (p: number) => Math.max(60, Math.min(1000, Math.round(p * (1 + gauss(rng) * k.power))));
  const cands = candidates(s.balls, k.plan === "near" ? 60 : 75, blackAt, rev);
  if (!cands.length) { const n = nearest(s); return shotFor(n.angle + gauss(rng) * 0.03, pw(350), NO_SPIN, rev); }
  if (k.plan === "leave") {
    const g = goodShots(s.balls, { limit: 6, rev, blackAt })[0];
    if (g) { const p = shotParts(g.shot, rev); return shotFor(Math.atan2(g.shot.b, g.shot.a) + err(g.cand), pw(p.power), p.spin, rev); }
  }
  const order = (c: Candidate) => (k.plan === "near" ? c.cueDist + c.objDist : c.ease);
  const c = [...cands].sort((a, b) => order(a) - order(b))[0]!;
  // A beginner hits most shots at a healthy middling pull; a good player about right for the distance.
  return shotFor(c.angle + err(c), pw(k.plan === "near" ? 520 : powerFor(c.cueDist, c.objDist, c.cut) * 0.8), NO_SPIN, rev);
}, (rng) => k.think * Math.exp(gauss(rng) * 0.25));

export default {
  beginner: skilled(SKILL.beginner!),
  good: skilled(SKILL.good!),
  master: skilled(SKILL.master!),
  rules: {
    "aim straight at my nearest ball, full power": player((s) => shotFor(nearest(s).angle, 1000, NO_SPIN, s.rev), () => 3),
    "aim straight at my nearest ball, half power": player((s) => shotFor(nearest(s).angle, 450, NO_SPIN, s.rev), () => 3),
    "aim anywhere, full power": player((s, rng) => shotFor(gauss(rng) * 10, 1000, NO_SPIN, s.rev), () => 2),
  },
  about: "Beginner: nearest clear pot, a middling pull every time, no thought for the next ball, object-ball line judged to 5 degrees, about 6.5 s a shot. Good: the easiest pot, power to suit, 2 degrees, 4.2 s. Master: picks the pot by the leave, uses spin, 0.7 degrees, 3 s.",
} satisfies Players;
