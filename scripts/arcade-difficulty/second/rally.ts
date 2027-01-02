/**
 * Rally's second pair of hands (2 Jan 2027), written apart from the contact-to-contact planner: a finger on the glass, tick by
 * tick, that sees the court a moment late and never plays the sim forward. It reads where a ball will land and where a return
 * will go by eye (straight flight, the side walls mirrored), misses by its own hand's error, and looks away from one ball to
 * the other at the cost of a reaction. The better ones aim gold, steer round a bumper, and put a safe return first when the
 * other ball is close behind.
 */
import { ARCADE_INPUT_DRAG } from "../../../src/lib/arcade/engine";
import { RALLY_BUMPER_R, RALLY_HUD_H, RALLY_PADDLE_LIFT, RALLY_TARGET_W, RALLY_V10_H, RALLY_V10_W, RALLY_V16_BALL_R, RALLY_WALL, rallyPaddleWOf, type RallyBall, type RallyState } from "../../../src/lib/arcade/rally";
import { driveEvents } from "../../arcade-skill-bands/bot";
import { gameOf, play } from "../bands";
import { personFor, type Player, type Strength } from "../lib";

const LO = RALLY_WALL + RALLY_V16_BALL_R;
const HI = RALLY_V10_W - LO;
const LINE = RALLY_V10_H - RALLY_PADDLE_LIFT - RALLY_V16_BALL_R;
const FAR = RALLY_HUD_H + RALLY_WALL + RALLY_V16_BALL_R;
/** Finger speed (px a tick), how often a gold ball is aimed at all, the eye's error per tick of flight left, and how often a bumper in the way is seen. */
const HANDS: Record<Strength, { speed: number; aims: number; read: number; sees: number }> = {
  beginner: { speed: 20, aims: 0.15, read: 0.3, sees: 0 },
  good: { speed: 32, aims: 0.7, read: 0.14, sees: 0.5 },
  master: { speed: 46, aims: 1, read: 0.04, sees: 1 },
};
const fold = (x: number): number => {
  const w = HI - LO;
  const v = (((x - LO) % (2 * w)) + 2 * w) % (2 * w);
  return LO + (v > w ? 2 * w - v : v);
};
const lands = (b: RallyBall) => (b.vy > 0 && b.y / 256 < LINE ? { t: (LINE - b.y / 256) / (b.vy / 256), x: fold(b.x / 256 + ((LINE - b.y / 256) * b.vx) / b.vy) } : null);
/** Where a return taken `share` of the half paddle off its middle crosses height y. */
const across = (x: number, share: number, y: number) => {
  const r = share * 0.5;
  return fold(x + ((LINE - y) * r) / Math.sqrt(1 - r * r));
};

export const player: Player = (p, strength) => hands(p, strength);

/** The same hands on another day: `day` only changes their own small errors (rally18-deal.ts looks for a 200 among them). */
export const hands = (p: Parameters<Player>[0], strength: Strength, day = ""): ReturnType<Player> => {
  const game = gameOf(p);
  const hand = HANDS[strength];
  const h = personFor(`rally2${day}`, p.seed, strength);
  const lag = h.lagTicks();
  const past: RallyState[] = [];
  let at = RALLY_V10_W / 2, ball = "", ready = 0, want = at;
  const { events } = driveEvents<RallyState>(
    game,
    (s, t) => {
      past.push(s);
      const seen = past[Math.max(0, past.length - 1 - lag)]!;
      const late = s.tick - seen.tick;
      const half = rallyPaddleWOf(seen) / 2;
      const coming = [{ b: seen as unknown as RallyBall, key: `b${seen.hits}`, gold: false }, ...seen.golds.map((g) => ({ b: g, key: `g${g.id}:${seen.goldHits}`, gold: true }))]
        .flatMap((c) => { const l = (seen.relaunch ?? 0) > seen.tick && !c.gold ? null : lands(c.b); return l ? [{ ...c, x: l.x, t: l.t - late }] : []; })
        .filter((c) => c.t > -2)
        .sort((a, b) => a.t - b.t);
      const next = coming[0];
      if (next && `${next.key}:${Math.sign(next.b.vx)}` !== ball) {
        ball = `${next.key}:${Math.sign(next.b.vx)}`;
        ready = t + h.reactTicks();
        let share = 0;
        const rest = coming[1];
        const safe = !rest || rest.t - next.t > 15 + Math.abs(rest.x - next.x) / hand.speed;
        if (next.gold && h.chance(hand.aims) && !h.slip() && (safe || strength !== "master")) {
          const a = seen.atk!;
          const marks = next.b.lit ? [{ x: a.difficult + a.lv.difficultW / 2, w: a.lv.difficultW, pay: 1.2 }, { x: a.standard + a.lv.standardW / 2, w: a.lv.standardW, pay: 1 }]
            : seen.spots!.map((l) => ({ x: l + RALLY_TARGET_W / 2, w: RALLY_TARGET_W, pay: 1 }));
          const bumpers = [seen.bumper!, seen.bumper2!].filter((_, i) => seen.tick >= (i ? a.lv.bumper2S : a.lv.bumper1S) * 60);
          let best = 0;
          for (let k = -18; k <= 18; k++) {
            const q = k / 20;
            const x = across(next.x, q, FAR);
            // A hand a few pixels out moves the far end by many: a mark is worth what is left each side of it.
            const swing = (Math.abs(across(next.x, q + 2 / half, FAR) - x) + Math.abs(across(next.x, q - 2 / half, FAR) - x)) / 2;
            for (const m of marks) {
              const spare = m.w / 2 + RALLY_V16_BALL_R - Math.abs(x - m.x);
              if (spare <= 0) continue;
              if (bumpers.some((u) => Math.abs(across(next.x, q, u.y) - u.x) < RALLY_BUMPER_R + RALLY_V16_BALL_R + 4) && h.chance(hand.sees)) continue;
              const v = m.pay * Math.min(1, spare / Math.max(1, swing)) - Math.abs(q) * 0.15 + h.normal() * (1 - hand.sees) * 0.15;
              if (v > best) [best, share] = [v, q];
            }
          }
        }
        want = next.x - share * half + h.aim() + h.normal() * hand.read * Math.max(0, next.t);
      }
      if (t < ready || !next) return null;
      const to = at + Math.max(-hand.speed, Math.min(hand.speed, want - at));
      if (Math.abs(to - at) < 0.5) return null;
      at = to;
      return { k: ARCADE_INPUT_DRAG, a: Math.max(0, Math.min(RALLY_V10_W, Math.round(at))), b: 0, c: 0, d: 0 };
    },
    game.init(p.seed),
  );
  return play(p, { events });
};
