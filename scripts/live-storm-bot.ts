/**
 * A scripted player of The Storm live (docs/live/games/storm.md): The Storm's own skill-band player (scripts/storm-bots.ts: it sees a
 * threat only after reacting to it, thinks between plans, aims with error and lags), who also sees lightning sent at it once it
 * is marked on the ground. Used by the checks and by nothing else.
 */
import { STORM_BOLT, STORM_H, STORM_INPUT_TARGET, STORM_TOP, STORM_W, stormClampTarget, stormClear, stormLive, type StormState, type StormThreat } from "../src/lib/arcade/storm";
import { FieldPhone } from "../src/lib/live/field/phone";
import { seatIn, stormLiveGame, type StormLiveState, type StormSeat } from "../src/lib/live/games/storm/game";
import { STORM_LIVE_TUNING as T } from "../src/lib/live/games/storm/tuning";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import type { SimBot } from "./live-field-sim";
import { ORACLE_OPTS, stormPlanTarget, type PlanOpts } from "./storm-oracle";

export type StormSkill = Exclude<SkillLevel, "perfect">;
/** storm-bots.ts's own shapes, with the planner's fan kept small enough for whole matches. */
const SHAPES: Record<StormSkill, { horizon: number; dirs: number; radii: readonly number[]; thinkMs: number; aimScale: number }> = {
  weak: { horizon: 24, dirs: 6, radii: [30, 80, 160], thinkMs: 260, aimScale: 2.2 },
  average: { horizon: 30, dirs: 8, radii: [24, 60, 120, 200], thinkMs: 220, aimScale: 2 },
  good: { horizon: 36, dirs: 8, radii: [20, 50, 90, 150, 220], thinkMs: 190, aimScale: 1.8 },
  great: { horizon: 42, dirs: 10, radii: [16, 40, 70, 110, 170, 240], thinkMs: 170, aimScale: 1.6 },
  near: { horizon: 48, dirs: 12, radii: [14, 30, 52, 80, 120, 170, 240], thinkMs: 150, aimScale: 1.5 },
  elite: { horizon: 50, dirs: 12, radii: [14, 30, 52, 80, 120, 170, 240], thinkMs: 140, aimScale: 1.4 },
};

/** The thumb: once a tick it is shown its seat and answers with a new target, if it has one. */
export class StormThumb {
  private readonly human: Human;
  private readonly opts: PlanOpts;
  private seen: number[] | null = null;
  private cells: number[] = [];
  private sentAt: { at: number; seen: number } | null = null;
  private next = 0;
  private sent = "";
  private pending: [number, number, number][] = [];
  /** `dodges`: false plays on as if nothing had been sent. `gold`: false leaves it all. */
  constructor(seed: number, readonly skill: StormSkill, private readonly dodges = true, gold = true) {
    this.human = new Human("storm", seed, skill);
    const shape = SHAPES[skill];
    this.opts = { ...ORACLE_OPTS, ...shape, grazes: false, cells: gold, safe: skill === "great" || skill === "near" || skill === "elite" ? 2 : 4 };
  }

  target(seat: StormSeat): { x: number; y: number } | null {
    const { human } = this;
    const s = seat.run;
    if (!this.seen) {
      this.seen = s.plan.threats.map((th) => th.t0 + human.reactTicks());
      this.cells = s.plan.cells.map((c) => c.t0 + human.reactTicks());
      this.next = 1 + human.reactTicks();
      this.sent = `${s.tx},${s.ty}`;
    }
    if (!seatIn(seat)) {
      this.pending.length = 0;
      this.next = s.tick + 1 + human.reactTicks();
      this.sent = "";
      return null;
    }
    const v = seat.volley;
    if (v && this.sentAt?.at !== v.at) this.sentAt = { at: v.at, seen: v.at + human.reactTicks() };
    if (s.tick >= this.next) {
      const [look, more] = this.dodges && v && v.end > s.tick && s.tick >= this.sentAt!.seen ? withVolley(s, v) : [s, null];
      let p = stormPlanTarget(look, {
        ...this.opts,
        sees: (th: StormThreat, i: number, tick: number) => (more && i >= more.from && i < more.from + more.n ? true : tick >= this.seen![more && i >= more.from ? i - more.n : i]!),
        seesCell: (i, tick) => tick >= this.cells[i]!,
      });
      if (human.slip(0.5)) {
        const a = human.u() * Math.PI * 2;
        p = { ...stormClampTarget((s.px >> 8) + Math.cos(a) * 80, (s.py >> 8) + Math.sin(a) * 80), touch: p.touch };
      }
      const aim = stormClampTarget(Math.round(p.x + human.aim(1, SHAPES[this.skill].aimScale)), Math.round(p.y + human.aim(1, SHAPES[this.skill].aimScale)));
      this.pending.push([s.tick + 1 + human.lagTicks(), aim.x, aim.y]);
      this.next = s.tick + human.thinkTicks(SHAPES[this.skill].thinkMs);
    }
    let take: [number, number, number] | null = null;
    while (this.pending.length && this.pending[0]![0] <= s.tick + 1) take = this.pending.shift()!;
    if (!take || `${take[1]},${take[2]}` === this.sent) return null;
    this.sent = `${take[1]},${take[2]}`;
    return { x: take[1], y: take[2] };
  }
}

/** The arena with the sent lightning in it as the storm's own, for the planner only. */
function withVolley(s: StormState, v: NonNullable<StormSeat["volley"]>): [StormState, { from: number; n: number }] {
  let from = s.plan.threats.findIndex((th) => th.t0 > v.at);
  if (from < 0) from = s.plan.threats.length;
  const extra = v.xs.map((x): StormThreat => ({ k: STORM_BOLT, t0: v.at, go: v.go, end: v.end, x: x * 256, y: 0, w: T.width, vx: 0, vy: 0 }));
  const put = <V>(list: readonly V[], more: readonly V[]): V[] => [...list.slice(0, from), ...more, ...list.slice(from)];
  return [{ ...s, plan: { ...s.plan, threats: put(s.plan.threats, extra) }, tf: put(s.tf, extra.map(() => 0)) }, { from, n: extra.length }];
}

/** Where a spark that wants to be hit by the storm itself goes: the nearest place that something of the storm's will be in. */
export function intoTheStorm({ run: s }: StormSeat): { x: number; y: number } | null {
  for (let in_ = 2; in_ <= 90; in_ += 4) {
    const tick = s.tick + in_;
    const live = s.plan.threats.filter((th) => stormLive(th, tick));
    if (!live.length) continue;
    const places: { x: number; y: number; far: number }[] = [];
    for (let x = 15; x < STORM_W; x += 20) for (let y = STORM_TOP + 20; y < STORM_H - 10; y += 20) {
      const far = Math.hypot(x - (s.px >> 8), y - (s.py >> 8));
      if (far <= in_ * 10 && live.some((th) => stormClear(th, tick, x * 256, y * 256) < -512)) places.push({ x, y, far });
    }
    if (places.length) return places.reduce((a, b) => (b.far < a.far ? b : a));
  }
  return null;
}

/** Two thumbs on the rules alone, no lines: the finished match, and every state to `see`. */
export function playStorm(seed: number, thumbs: readonly [StormThumb | null, StormThumb | null], see?: (s: StormLiveState, was: StormLiveState) => void, game = stormLiveGame): StormLiveState {
  let s = game.init(seed, { level: "normal", decider: false });
  while (!game.isOver(s)) {
    const was = s;
    const inputs = thumbs.map((thumb, i) => {
      const to = thumb?.target(s.seats[i as 0 | 1]);
      return to ? { t: s.tick + 1, k: STORM_INPUT_TARGET, a: to.x, b: to.y, c: 0, d: 0 } : null;
    });
    s = game.step(s, inputs);
    see?.(s, was);
  }
  return s;
}

/** The scripted player on a phone: it plays the arena its own screen shows. */
export class StormBot implements SimBot<StormLiveState> {
  readonly phone = new FieldPhone(stormLiveGame);
  /** Frames on which its own arena, as drawn, had gone back on a hit, a cell, a strike or what was coming. */
  corrected = 0;
  private thumb: StormThumb;
  private last: StormSeat | null = null;
  private tick = 0;
  constructor(seed: number, skill: StormSkill) {
    this.thumb = new StormThumb(seed, skill);
  }
  frame(now: number, _dt: number): void {
    const { phone, last } = this;
    if (phone.phase !== "playing" || phone.seat < 0) return void (this.last = null);
    const s = phone.frames(now).at(-1)!;
    const mine = s.seats[phone.seat as 0 | 1];
    if (last && s.tick >= this.tick && (mine.run.hits < last.run.hits || mine.run.cells < last.run.cells || (mine.volley?.at ?? 0) < (last.volley?.at ?? 0) || mine.lane.landed < last.lane.landed)) this.corrected++;
    this.last = mine;
    if (s.tick < 1 || s.tick <= this.tick) return;
    this.tick = s.tick;
    const to = this.thumb.target(mine);
    if (!to) return;
    phone.input(STORM_INPUT_TARGET, [to.x, to.y], now);
    // Their own hand may change the tick being drawn (it is dated the tick after this moment): that is no correction.
    this.last = phone.frames(now).at(-1)!.seats[phone.seat as 0 | 1];
  }
}
