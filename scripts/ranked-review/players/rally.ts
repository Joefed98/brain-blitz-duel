/** Rally rallyRev 17: a player that reads each landing with an error, goes there, and (if it knows how) turns gold balls onto the pads and panels. Written for this review. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { rallyGameFor, rallyPaddleWOf, RALLY_PADDLE_LIFT, RALLY_V10_H, RALLY_V16_BALL_R, type RallyState } from "../../../src/lib/arcade/rally";
import { arcade, type Level, type Players, type Rng, type Who } from "../lib";

const LINE = (RALLY_V10_H - RALLY_PADDLE_LIFT - RALLY_V16_BALL_R) * 256;
interface Skill { react: number; read: number; place: number; finger: number; aim: number; slip: number }
const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r.next())) * Math.cos(6.2832 * r.next());
const only = (s: RallyState, id: number): RallyState => ({ ...s, golds: id < 0 ? [] : s.golds.filter((g) => g.id === id), relaunch: id < 0 ? s.relaunch ?? 0 : 1e9, atk: { ...s.atk!, due: [0, 0] } });
/** When and where a ball comes down to the paddle, the paddle out of it. */
function arrive(game: any, s: RallyState, id: number): { t: number; x: number } | null {
  let t = only(s, id);
  for (let i = 0; i < 300 && !game.isOver(t); i++) {
    const b: any = id < 0 ? t : t.golds[0];
    if (!b) return null;
    if (b.vy > 0 && b.y + b.vy >= LINE && b.y <= LINE) return { t: t.tick + 1, x: (b.x + (b.vx * (LINE - b.y)) / b.vy) / 256 };
    t = game.step(t, null);
  }
  return null;
}
/** The place on the paddle that sends a gold ball onto a pad (or, lit, onto a panel): the middle of the widest run of places that do. */
function aimed(game: any, s: RallyState, id: number, at: { t: number; x: number }): number {
  const half = rallyPaddleWOf(s) / 2, n = 15, pay: number[] = [];
  for (let k = 0; k < n; k++) {
    const off = (((2 * k) / (n - 1)) - 1) * half * 0.9;
    const to = Math.round(at.x - off);
    let t = only(s, id);
    const a0 = t.atk!, v0 = a0.setups * 10 + a0.standards * 15 + a0.difficults * 20, hits = t.goldHits;
    for (let i = 0; i < 330 && !game.isOver(t); i++) {
      t = game.step(t, i === 0 ? { t: t.tick + 1, k: ARCADE_INPUT_DRAG, a: Math.max(0, Math.min(420, to)), b: 0, c: 0, d: 0 } : null);
      if (!t.golds[0] || (t.goldHits > hits && t.golds[0].vy > 0)) break;
    }
    pay.push(t.goldHits > hits ? t.atk!.setups * 10 + t.atk!.standards * 15 + t.atk!.difficults * 20 - v0 : -1);
  }
  let best = -1, off = 0;
  for (let k = 0; k < n; k++) {
    if (pay[k]! <= 0) continue;
    const w = pay[k]! + 4 * (+((pay[k - 1] ?? 0) > 0) + +((pay[k + 1] ?? 0) > 0)) - Math.abs(k - 7) * 0.1;
    if (w > best) { best = w; off = (((2 * k) / (n - 1)) - 1) * half * 0.9; }
  }
  return off;
}
export const play = (k: Skill): Who => async (p, rng, level: Level) => {
  const game: any = rallyGameFor(p.rallyRev, level);
  let last: any = null;
  const run = await arcade(() => {
    let finger = 210, sent = -1, goal = 210, free = k.react, hits = 0;
    const read = new Map<string, { err: number; place: number; off: number | null; seen: number }>();
    return (t, s: any) => {
      last = s;
      if (s.hits + s.goldHits !== hits) { hits = s.hits + s.goldHits; free = t + Math.round(k.react * (0.85 + 0.3 * rng.next())) + (rng.next() < k.slip ? 14 : 0); }
      if (t >= free && t % 5 === 0) {
        const ids = [...((s.relaunch ?? 0) > s.tick ? [] : [-1]), ...s.golds.map((g: any) => g.id as number)];
        const list = ids.map((id) => ({ id, at: arrive(game, s, id) })).filter((q) => q.at).sort((a, b) => a.at!.t - b.at!.t);
        let pick = list[0];
        // Two at once it cannot reach: the blue one, which costs a life.
        if (pick && pick.id >= 0) { const blue = list.find((q) => q.id < 0); if (blue && blue.at!.t - pick.at!.t < k.react * 0.7 + 4 && Math.abs(blue.at!.x - pick.at!.x) > rallyPaddleWOf(s) * 0.45) pick = blue; }
        if (pick) {
          const left = pick.at!.t - t, key = `${pick.id}:${s.hits}:${s.goldHits}`;
          let r = read.get(key);
          if (!r) read.set(key, (r = { err: gauss(rng), place: gauss(rng) * k.place, off: null, seen: t }));
          if (r.off === null && pick.id >= 0 && left > 10) r.off = rng.next() < k.aim ? aimed(game, s, pick.id, pick.at!) : 0;
          goal = pick.at!.x - (r.off ?? 0) + r.place + r.err * k.read * Math.max(0, left - 6);
        }
      }
      finger += Math.max(-k.finger, Math.min(k.finger, goal - finger));
      const a = Math.max(0, Math.min(420, Math.round(finger)));
      if (Math.abs(a - sent) < 2) return null;
      sent = a;
      return { t, k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 };
    };
  })(p, rng, level);
  const a = last.atk;
  return { ...run, facts: { ends: last.tick / 60, livesLeft: last.lives, gold: last.goldHits, blue: last.hits, setups: a.setups, finishes: a.standards + a.difficults } };
};
const follow = (gold: boolean): Who => arcade(() => (t, s: any) => {
  if (t % 3) return null;
  const b = gold ? [s, ...s.golds].filter((q: any) => q.vy > 0).sort((q: any, r: any) => r.y - q.y)[0] : s;
  return b ? { t, k: ARCADE_INPUT_DRAG, a: Math.max(0, Math.min(420, Math.round(b.x / 256))), b: 0, c: 0, d: 0 } : null;
});
export default {
  about: "Beginner: 0.38 s, puts the paddle 13 px out, returns what it can and aims at nothing. Good: 0.23 s, 6 px out, works out a place on the paddle for a pad or panel two gold balls in three. Master: 0.16 s, 2.5 px out, every gold ball aimed.",
  beginner: play({ react: 23, read: 0.32, place: 13, finger: 14, aim: 0, slip: 0.12 }),
  good: play({ react: 14, read: 0.16, place: 6, finger: 24, aim: 0.66, slip: 0.04 }),
  master: play({ react: 10, read: 0.04, place: 2.5, finger: 34, aim: 1, slip: 0.005 }),
  rules: {
    "stay under the lowest ball": follow(true),
    "only the blue ball": follow(false),
    "good hands, aims at nothing (no idea of the pads)": play({ react: 14, read: 0.16, place: 6, finger: 24, aim: 0, slip: 0.04 }),
  },
} satisfies Players;
