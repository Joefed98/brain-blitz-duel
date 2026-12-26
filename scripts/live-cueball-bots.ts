/**
 * Scripted Cue Ball live players (docs/live/games/cue-ball.md): the shot search of scripts/pool-oracle.ts with a human's
 * unsteady hand, for live-cueball-check, the try-it page and the tuning numbers. A tool, not a check. The bots' aim may use
 * floats: only the shot they send is played.
 *
 *   bun scripts/live-cueball-bots.ts [matches=60] [level=normal]     what matches come to, for three pairs of players
 */
import { fp, rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_INPUT_SHOT, POOL_REV, type PoolBall } from "../src/lib/arcade/pool";
import { FieldPhone } from "../src/lib/live/field/phone";
import type { FieldClientMessage } from "../src/lib/live/field/protocol";
import { lagOpen } from "../src/lib/live/games/cueball/control";
import { CUE_BALL_INPUT_LAG } from "../src/lib/live/games/cueball/lag";
import { CUE_BALL_LIVE_TUNING, type CueBallLiveTuning } from "../src/lib/live/games/cueball/tuning";
import { cueBallCamera } from "../src/lib/live/games/cueball/view";
import { CUE_BALL_INPUT_PLACE, cueBallBlackOpen, cueBallLiveGame, cueBallLiveWith, cueBallMayPlace, cueBallMine, HAND_ANY, HAND_BAULK, type CueBallLiveState, type CueBallTable } from "../src/lib/live/games/cueball/game";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import type { SimBot } from "./live-field-sim";
import { candidates, NO_SPIN, powerFor, shotFor, type Shot } from "./pool-oracle";

export interface CueSkill {
  /** The worst the aim is off, degrees, and the pull, per cent. */
  aim: number;
  pull: number;
  /** Ticks taken over a shot. */
  think: number;
}
export const CUE_SKILLS: Readonly<Record<"casual" | "club" | "expert", CueSkill>> = {
  casual: { aim: 2.4, pull: 14, think: 420 },
  club: { aim: 1, pull: 8, think: 330 },
  expert: { aim: 0.25, pull: 4, think: 240 },
};

type Press = { k: number; p: number[] };

export class CueBallBot {
  private rng: number;
  private turns = -1;
  private placed = false;
  private played = false;
  constructor(seed: number, readonly seat: number, readonly skill: CueSkill) {
    this.rng = (seed ^ (0x51ed + seat * 0x2f1b)) | 0;
  }
  private below(n: number): number {
    const r = rngBelow(this.rng, n);
    this.rng = r.state;
    return r.value;
  }
  /** Off by up to `most` either way, middling misses likelier than wild ones. */
  private off(most: number): number {
    return ((this.below(2001) + this.below(2001) - 2000) / 2000) * most;
  }

  /** What this player does on the next tick, looking at the state now; null for nothing. */
  press(s: CueBallLiveState): Press | null {
    if (!s.openedAt) {
      const o = s.opener;
      if (o.struck[this.seat] || s.tick - o.since < 120) return null;
      // About the pull that stops on the near cushion, from this line.
      const best = 640 - ((o.line / 256 - POOL_BAULK_Y) * 0.55);
      return { k: CUE_BALL_INPUT_LAG, p: [Math.max(1, Math.min(1000, Math.round(best * (1 + this.off(this.skill.pull) / 100))))] };
    }
    const { play } = s;
    if (play.turn !== this.seat || play.moving) return null;
    if (play.turns !== this.turns) Object.assign(this, { turns: play.turns, placed: false, played: false });
    const waited = play.tick - play.since;
    const t = play.table;
    if (t.hand !== 0 && !this.placed && waited >= this.skill.think - 60) {
      this.placed = true;
      const at = this.place(t);
      if (at) return { k: CUE_BALL_INPUT_PLACE, p: [at.x, at.y] };
    }
    if (waited < this.skill.think || this.played) return null;
    this.played = true;
    const shot = this.shot(t);
    return { k: POOL_INPUT_SHOT, p: [shot.a, shot.b, shot.c, shot.d] };
  }

  private ways(t: CueBallTable, balls: readonly PoolBall[]) {
    const mine = cueBallMine(balls, this.seat);
    const up = mine.filter((b) => !b.down && b.id >= 1 && b.id <= 7).length;
    return candidates(mine, 70, cueBallBlackOpen(t, this.seat) ? up : 0, POOL_REV);
  }

  private place(t: CueBallTable): { x: number; y: number } | null {
    if (t.breaking) return { x: fp(195 + this.below(121) - 60), y: fp(POOL_BAULK_Y + 5) };
    let best: { x: number; y: number; ease: number } | null = null;
    for (let i = 0; i < 40; i++) {
      const x = fp(POOL_CL + 10) + this.below(fp(POOL_CR - POOL_CL - 20));
      const y = fp(POOL_CT + 10) + this.below(fp(POOL_CB - POOL_CT - 20));
      if (!cueBallMayPlace(t.balls, t.hand === HAND_BAULK ? HAND_BAULK : HAND_ANY, x, y)) continue;
      const way = this.ways(t, t.balls.map((b) => (b.id === POOL_CUE ? { ...b, x, y } : b)))[0];
      if (way && (!best || way.ease < best.ease)) best = { x, y, ease: way.ease };
    }
    return best;
  }

  private shot(t: CueBallTable): Shot {
    const cue = t.balls.find((b) => b.id === POOL_CUE)!;
    const wobble = (angle: number, power: number): Shot => shotFor(angle + (this.off(this.skill.aim) * Math.PI) / 180, Math.max(40, Math.min(1000, Math.round(power * (1 + this.off(this.skill.pull) / 100)))), NO_SPIN, POOL_REV);
    if (t.breaking) {
      const head = t.balls.filter((b) => b.id !== POOL_CUE).reduce((a, b) => (b.y > a.y ? b : a));
      return wobble(Math.atan2(head.y - cue.y, head.x - cue.x), 1000);
    }
    const way = this.ways(t, t.balls)[0];
    if (way) return wobble(way.angle, powerFor(way.cueDist, way.objDist, way.cut) * 0.8);
    // Nothing on: roll up to the nearest ball of theirs that can be hit straight, else at the nearest one.
    const mine = cueBallMine(t.balls, this.seat).filter((b) => !b.down && b.id !== POOL_CUE);
    const black = cueBallBlackOpen(t, this.seat);
    const targets = mine.filter((b) => (b.id >= 1 && b.id <= 7) || (black && b.id === 8)).sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y));
    const seen = targets.find((b) => {
      const l = Math.hypot(b.x - cue.x, b.y - cue.y);
      return mine.every((o) => {
        if (o.id === b.id) return true;
        const along = ((o.x - cue.x) * (b.x - cue.x) + (o.y - cue.y) * (b.y - cue.y)) / l;
        const side = Math.abs((o.x - cue.x) * (b.y - cue.y) - (o.y - cue.y) * (b.x - cue.x)) / l;
        return along < 0 || along > l || side > 2 * R;
      });
    });
    const to = seen ?? targets[0]!;
    return wobble(Math.atan2(to.y - cue.y, to.x - cue.x), 330);
  }
}

/** The same player on a phone: it plays what its camera draws, and measures how smoothly the balls are drawn. */
export class CueBallSimBot implements SimBot<CueBallLiveState> {
  readonly phone: FieldPhone<CueBallLiveState>;
  readonly camera: ReturnType<typeof cueBallCamera>;
  /** The furthest any ball moved between two drawn frames of one shot, px: as drawn, and drawn plainly at this moment. */
  worst = { drawn: 0, plain: 0 };
  /** Shots sent, and turns drawn going backwards. */
  sent = 0;
  backwards = 0;
  private readonly hand: CueBallBot;
  private last: { drawn: CueBallLiveState; plain: CueBallLiveState } | null = null;
  private frames = 0;

  constructor(seat: 0 | 1, seed: number, skill: CueSkill, tuning: CueBallLiveTuning = CUE_BALL_LIVE_TUNING, private readonly lastMoment = false) {
    this.phone = new FieldPhone(cueBallLiveWith(tuning));
    this.camera = cueBallCamera(this.phone, tuning);
    this.hand = new CueBallBot(seed, seat, skill);
  }

  frame(now: number): FieldClientMessage | null {
    const { phone } = this;
    const v = phone.phase === "playing" ? this.camera.view(now) : null;
    if (!v) {
      this.last = null;
      return null;
    }
    const live = phone.at(Infinity, now)!;
    const was = this.last;
    this.last = { drawn: v.state, plain: live };
    if (was) {
      if (v.state.tick < was.drawn.tick) this.backwards++;
      this.worst.drawn = Math.max(this.worst.drawn, moved(was.drawn, v.state));
      this.worst.plain = Math.max(this.worst.plain, moved(was.plain, live));
    }
    const o = live.opener;
    const may = v.opening ? lagOpen(o, phone.seat) && live.openedAt === 0 : v.mine && (!this.lastMoment || v.clock === 1);
    const press = may ? this.hand.press(this.lastMoment ? hurried(live) : live) : null;
    if (press) {
      phone.input(press.k, press.p, now);
      if (press.k === POOL_INPUT_SHOT) this.sent++;
    }
    return ++this.frames % 6 === 0 && v.mine ? phone.show([live.play.turns, 0, 0, 0, 0, 0], now) : null;
  }
}
/** As if this player had thought for as long as they wanted. */
const hurried = (s: CueBallLiveState): CueBallLiveState => ({ ...s, play: { ...s.play, since: s.play.since - 100_000 } });
/** How far the ball that moved most went between two states of one shot, px (0 when they aren't of one shot, or one was put back). */
function moved(a: CueBallLiveState, b: CueBallLiveState): number {
  if (a.play.turns !== b.play.turns || !b.play.table.shot) return 0;
  return Math.max(...b.play.table.balls.map((p, i) => (p.down ? 0 : Math.hypot(p.x - a.play.table.balls[i]!.x, p.y - a.play.table.balls[i]!.y) / 256)));
}

export interface CueMatch {
  state: CueBallLiveState;
  logs: ArcadeInputEvent[][];
  shots: number;
  calls: string[];
  ms: number;
}

/** A whole match with no network between them. */
export function playCueBall(seed: number, skills: readonly [CueSkill, CueSkill], level: Level = "normal", decider = false, game = cueBallLiveGame): CueMatch {
  const began = performance.now();
  const bots = skills.map((skill, seat) => new CueBallBot(seed, seat, skill));
  let s = game.init(seed, { level, decider });
  const logs: ArcadeInputEvent[][] = [[], []];
  const calls: string[] = [];
  let shots = 0;
  let was = s.play.table.call;
  while (!game.isOver(s)) {
    const inputs = bots.map((bot, seat): ArcadeInputEvent | null => {
      const press = bot.press(s);
      if (!press) return null;
      const [a = 0, b = 0, c = 0, d = 0] = press.p;
      const e = { t: s.tick + 1, k: press.k, a, b, c, d };
      logs[seat]!.push(e);
      if (press.k === POOL_INPUT_SHOT) shots++;
      return e;
    });
    s = game.step(s, inputs);
    if (s.play.table.call !== was) calls.push((was = s.play.table.call)!.what);
  }
  return { state: s, logs, shots, calls, ms: performance.now() - began };
}

if (import.meta.main) {
  const n = Number(process.argv[2] ?? 60);
  const level = LEVELS.find((l) => l === process.argv[3]) ?? "normal";
  const pairs = [["casual", "casual"], ["club", "club"], ["expert", "expert"], ["club", "casual"]] as const;
  for (const [a, b] of pairs) {
    const games = Array.from({ length: n }, (_, i) => playCueBall(i + 1, [CUE_SKILLS[a], CUE_SKILLS[b]], level));
    const mean = (f: (m: CueMatch) => number) => games.reduce((x, m) => x + f(m), 0) / n;
    const over = games.map((m) => ({ ...cueBallLiveGame.standing(m.state), call: m.state.play.table.call?.what, first: m.state.opener.first!, timeUp: m.state.play.table.timeUp }));
    const count = (f: (o: (typeof over)[number]) => boolean) => over.filter(f).length;
    const calls = games.flatMap((m) => m.calls).reduce<Record<string, number>>((c, k) => ({ ...c, [k]: (c[k] ?? 0) + 1 }), {});
    const secs = games.map((m) => m.state.tick / 60).sort((x, y) => x - y);
    console.log(`${a} v ${b} (${level}): ${Math.round(secs[n >> 1]!)} s in the middle, ${Math.round(secs[Math.floor(n * 0.9)]!)} s at 9 in 10; ${mean((m) => m.shots).toFixed(0)} shots; ` +
      `won on the black ${count((o) => o.call === "black-won")}, lost on it ${count((o) => o.call === "black-lost")}, at time ${count((o) => o.timeUp)}, drawn ${count((o) => o.winner === null)}; ` +
      `seat 1 won ${count((o) => o.winner === 0)}, the breaker ${count((o) => o.winner === o.first)}; the winner had fewer points ${count((o) => o.winner !== null && o.points[o.winner]! < o.points[1 - o.winner]!)}; ` +
      `points ${mean((m) => Math.max(...cueBallLiveGame.standing(m.state).points)).toFixed(0)} to ${mean((m) => Math.min(...cueBallLiveGame.standing(m.state).points)).toFixed(0)}; ${mean((m) => m.ms).toFixed(0)} ms each\n   ${JSON.stringify(calls)}`);
  }
}
