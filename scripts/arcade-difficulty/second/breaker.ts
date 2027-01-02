/**
 * A second pair of hands for Breaker's charged returns (brkRev 17 on), written apart from the player the levels were tuned
 * with: it never plays the sim on to see what a return would do. It follows the ball with its eyes, guesses where the ball
 * comes down, stands there, and points the return at a brick with a ruler: the straight line from the paddle, or the line that
 * comes off one side wall. How well it knows to stand still, and to aim at all, is its strength.
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import {
  brk16Next, brkAim, BRK17_AIM_PX, BRK_BALL_R, BRK_BRICK_H, BRK_BRICK_W, BRK_V9_W, BRK_WALL, brkDeepBrickXY, brkPaddleWOf, brkPaddleY, type BrkState,
} from "../../../src/lib/arcade/breaker";
import { driveEvents, type BotCtx } from "../../arcade-skill-bands/bot";
import { personFor, type Player, type Strength } from "../lib";
import { gameOf, play } from "../bands";

/** px a tick the finger slides; the eye's error on a landing, px a tick still to fall; where the finger stops, px; how often it
 * stands still before the ball lands, points the return, and looks for a line off a wall; the rest it takes before a launch. */
const HANDS: Record<Strength, { slide: number; eye: number; place: number; stand: number; point: number; bank: number; look: number }> = {
  beginner: { slide: 11, eye: 0.42, place: 19, stand: 0.5, point: 0.1, bank: 0, look: 46 },
  good: { slide: 21, eye: 0.2, place: 11, stand: 0.85, point: 0.5, bank: 0.3, look: 30 },
  master: { slide: 32, eye: 0.065, place: 5, stand: 0.98, point: 0.95, bank: 0.9, look: 18 },
};
const LO = BRK_WALL + BRK_BALL_R;
const HI = BRK_V9_W - BRK_WALL - BRK_BALL_R;

/** The offsets on a pad `width` wide and the way each sends the ball, as px across for a px up. */
function fan(width: number): { off: number; lean: number }[] {
  return Array.from({ length: 41 }, (_, i) => {
    const off = Math.round((i / 20 - 1) * (width / 2));
    const [x, y] = brkAim(off * 256, width);
    return { off, lean: x / -y };
  });
}
/** Where a ball leaving `from` at this lean is across after climbing `up` px, off the side walls. */
function across(from: number, lean: number, up: number): number {
  const w = HI - LO;
  const x = (((from + lean * up - LO) % (2 * w)) + 2 * w) % (2 * w);
  return LO + (x > w ? 2 * w - x : x);
}

export function bot({ game, seed, human }: BotCtx & { strength?: Strength }, strength: Strength = (human as { level: string }).level === "elite" ? "master" : (human as { level: string }).level === "good" ? "good" : "beginner") {
  void seed;
  const me = HANDS[strength];
  const s0 = game.init(seed) as BrkState;
  const width = brkPaddleWOf(s0);
  const lineY = brkPaddleY(s0) - BRK_BALL_R;
  const pad = fan(width);
  const held = fan(BRK17_AIM_PX * 2);
  const past: BrkState[] = [];
  let finger = s0.paddleX, sent = s0.aimX, goal = finger, ball = "", goAt = 0, err = 0, off = 0, stand = true, tapAt = -1, quiet = 0, letGo = -1, held0 = false;

  /** The offset whose line first meets a brick best worth hitting: low bricks when there are many, the nearest line when few. */
  const ruler = (s: BrkState, from: number, ways: { off: number; lean: number }[], turn: number): number => {
    const left = s.bricks.flatMap((hp, i) => (hp > 0 ? [i] : []));
    let best = -1, pick = 0;
    for (const way of ways) {
      // The bricks this line passes, lowest first: a charged ball wants a long run of them, any ball wants one.
      let run = 0, first = 0;
      for (const i of left) {
        const at = brkDeepBrickXY(s, i, s.tick + 60);
        const up = lineY - (at.y + BRK_BRICK_H / 2);
        const banked = Math.abs(from + way.lean * up - across(from, way.lean, up)) > 1;
        if (banked && turn === 0) continue;
        const gap = Math.abs(across(from, way.lean, up) - (at.x + BRK_BRICK_W / 2));
        if (gap < BRK_BRICK_W / 2 - 2) { run += 1; first = Math.max(first, 1 - gap / BRK_BRICK_W); }
      }
      const worth = Math.min(run, 5) + first - Math.abs(way.lean) * 0.15;
      if (worth > best) { best = worth; pick = way.off; }
    }
    return pick;
  };

  return driveEvents<BrkState>(game, (s, t): Omit<ArcadeInputEvent, "t"> | null => {
    past.push(s);
    const v = past[Math.max(0, past.length - 1 - human.lagTicks())]!;
    const press = { k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 };
    const slide = (to: number) => {
      finger += Math.max(-me.slide, Math.min(me.slide, to - finger));
      const a = Math.round(Math.max(0, Math.min(BRK_V9_W, finger)));
      return a === sent ? null : ((sent = a), { k: ARCADE_INPUT_DRAG, a, b: 0, c: 0, d: 0 });
    };
    if ((s.hold ?? 0) > 0) {
      if (!held0) {
        held0 = true;
        goal = s.paddleX + ruler(s, s.balls.find((b) => b.vx === 0 && b.vy === 0)!.x / 256, held, human.chance(me.bank) ? 1 : 0) + human.aim(1, 0.7);
        goAt = t + human.reactTicks();
        letGo = goAt + me.look + Math.max(0, human.timingTicks());
        finger = s.paddleX;
      }
      if (t >= letGo) { finger = sent = s.paddleX; return press; }
      return t >= goAt ? slide(goal) : null;
    }
    if (held0) { held0 = false; finger = s.paddleX; sent = s.aimX; goal = finger; ball = ""; }
    if (s.pause > 0) {
      if (tapAt < 0) tapAt = t + human.reactTicks() + me.look;
      if (t < tapAt) return null;
      tapAt = -1; ball = "";
      return press;
    }
    const down = v.balls.filter((b) => b.vy > 0).map((b) => ({ b, left: (lineY * 256 - b.y) / b.vy })).filter((b) => b.left > -1).sort((a, b) => a.left - b.left)[0];
    if (brk16Next(s) >= 0 && t > quiet && (!down || down.left > 50)) { quiet = t + 40; return press; }
    if (down) {
      const key = `${v.hits}:${v.charged}:${Math.sign(down.b.vx)}:${v.balls.length}`;
      const x = across(down.b.x / 256, down.b.vx / down.b.vy, (down.left * down.b.vy) / 256);
      if (key !== ball) {
        ball = key;
        err = human.normal() * me.eye;
        stand = human.chance(me.stand);
        goAt = t + Math.max(0, human.reactTicks() - human.lagTicks());
        off = human.chance(me.point) ? ruler(s, x, pad, human.chance(me.bank) ? 1 : 0) * 0.85 : 0;
        off += human.normal() * me.place;
        goal = Number.NaN;
      }
      if (t >= goAt) {
        const want = x + err * down.left - off;
        if (Number.isNaN(goal) || Math.abs(want - goal) > width * 0.25) goal = want;
      }
    }
    if (Number.isNaN(goal)) return null;
    return slide(stand ? goal : goal + (t % 10 < 5 ? 5 : -5));
  }, s0);
}

export const player: Player = (puzzle, strength) => {
  const seed = Number(puzzle.seed ?? 0);
  const out = bot({ game: gameOf(puzzle), seed, rev: puzzle.brkRev ?? null, human: personFor("breaker-ruler", seed, strength), fixes: true } as BotCtx, strength);
  return play(puzzle, { events: out.events });
};
