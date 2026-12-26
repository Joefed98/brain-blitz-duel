/**
 * A scripted player for Puck Rush live: the phone's own code with a bot's thumb. It sees only what is drawn, waits a
 * human's reaction before acting on it, moves its thumb at a human's speed and aims badly now and then. Used by
 * live-puck-rush-check and as the page's ?bot=1. A tool, not a check.
 */
import { PR_U } from "../src/lib/arcade/puckrush";
import { FieldPhone } from "../src/lib/live/field/phone";
import { PUCK_RUSH_LIVE_INPUT, PUCK_RUSH_LIVE_PLAY, PUCK_RUSH_LIVE_REACH, puckRushLiveReach, puckRushLiveTurn, puckRushLiveWith, type PuckRushLiveState } from "../src/lib/live/games/puckrush/game";
import { PUCK_RUSH_LIVE_TUNING, type PuckRushLiveTuning } from "../src/lib/live/games/puckrush/tuning";
import { PuckRushLiveCamera, type PuckRushLiveView } from "../src/lib/live/games/puckrush/view";
import { simRandom, type SimBot } from "./live-field-sim";

/** Table units its thumb moves a tick at most, how far off it aims at worst (table units), and how late it sees (ms). */
export interface PuckRushSkill {
  speed: number;
  error: number;
  reaction: number;
}
export const PUCK_RUSH_EVEN: PuckRushSkill = { speed: 0.09, error: 0.3, reaction: 180 };

const REACH = PUCK_RUSH_LIVE_REACH / PR_U;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
type Spot = { x: number; y: number };

export class PuckRushBot implements SimBot<PuckRushLiveState> {
  readonly phone: FieldPhone<PuckRushLiveState>;
  readonly camera: PuckRushLiveCamera;
  /** Moves of the drawn puck over twice its top speed: how many, and the longest, table units. The same for a drawing
   *  without the camera, and for the other player's drawn stick against its own top speed. */
  jumps = { drawn: 0, worst: 0, plainDrawn: 0, plainWorst: 0, stick: 0, frames: 0 };
  /** How late the puck was drawn, ticks, each time this player struck it hard. */
  readonly strikes: number[] = [];
  private readonly below: (n: number) => number;
  /** How far its stick goes. */
  private readonly S: { x: number; low: number; high: number };
  private at: Spot;
  private seen: { now: number; puck: Spot; play: boolean }[] = [];
  /** Where it is driving the stick to, once it has wound up. */
  private through: Spot | null = null;
  private aim: Spot = { x: 0, y: 1.8 };
  private last: { puck: Spot; plain: Spot; theirs: Spot; play: boolean } | null = null;

  constructor(seed: number, private readonly skill: PuckRushSkill = PUCK_RUSH_EVEN, private readonly tuning: PuckRushLiveTuning = PUCK_RUSH_LIVE_TUNING) {
    this.phone = new FieldPhone(puckRushLiveWith(tuning));
    this.camera = new PuckRushLiveCamera(this.phone, tuning);
    this.below = simRandom(seed * 7 + 1);
    const { x, low, high } = puckRushLiveReach(tuning);
    this.S = { x: x / PR_U, low: low / PR_U, high: high / PR_U };
    this.at = { x: 0, y: -tuning.stickRest };
    this.pick();
  }

  /** -1 to 1. */
  private roll(): number {
    return this.below(2001) / 1000 - 1;
  }
  /** The next shot: at the goal, or off a side rail into it. */
  private pick(): void {
    const at = this.roll() * this.tuning.goalHalf;
    const bank = this.roll();
    this.aim = { x: bank > 0.5 ? 2 - at : bank < -0.5 ? -2 - at : at, y: 1.8 };
  }

  /** One drawn frame, `dt` ms after the last. */
  frame(now: number, dt: number): void {
    const { phone, S } = this;
    const frames = phone.frames(now);
    const v = phone.phase === "playing" ? this.camera.view(now, frames) : null;
    if (!v) return void (this.last = null);
    const raw = frames[frames.length - 1]!;
    this.measure(v, phone.seat === 1 ? puckRushLiveTurn(raw) : raw, dt);
    this.seen.push({ now, puck: v.puck, play: v.state.phase === PUCK_RUSH_LIVE_PLAY });
    while (this.seen.length > 2 && this.seen[1]!.now <= now - this.skill.reaction) this.seen.shift();
    const to = this.think();
    const reach = (this.skill.speed * dt * 60) / 1000;
    const far = Math.hypot(to.x - this.at.x, to.y - this.at.y);
    const k = far > reach ? reach / far : 1;
    const next = { x: clamp(this.at.x + (to.x - this.at.x) * k, -S.x, S.x), y: clamp(this.at.y + (to.y - this.at.y) * k, S.low, S.high) };
    if (next.x !== this.at.x || next.y !== this.at.y) phone.input(PUCK_RUSH_LIVE_INPUT, [Math.round(next.x * PR_U), Math.round(next.y * PR_U), 1], now);
    this.at = next;
  }

  /** Where the thumb heads now. */
  private think(): Spot {
    const [was, next] = [this.seen[0]!, this.seen[1] ?? this.seen[0]!];
    const { skill, S, tuning: T } = this;
    const span = Math.max(1, ((next.now - was.now) * 60) / 1000);
    const v = { x: (next.puck.x - was.puck.x) / span, y: (next.puck.y - was.puck.y) / span };
    const home = { x: clamp(was.puck.x * 0.4, -0.3, 0.3), y: -1.4 };
    if (!was.play || was.puck.y > 0.1) return (this.through = null), home;
    // Coming in fast: get in its way, not quite where it will be.
    if (v.y < -0.02) {
      this.through = null;
      let x = was.puck.x + (v.x * (home.y - was.puck.y)) / v.y;
      if (Math.abs(x) > 1) x = Math.sign(x) * (2 - Math.abs(x));
      return { x: clamp(x + this.aim.x * 0.5 * skill.error, -S.x, S.x), y: home.y };
    }
    if (this.through) {
      if (Math.hypot(this.at.x - this.through.x, this.at.y - this.through.y) > 0.02) return this.through;
      this.through = null;
      this.pick();
    }
    // Slow or still: where it will be by the time the thumb gets there, wind up behind it, then drive through it.
    const lead = skill.reaction * 0.06 + 6;
    const slows = (1 - (1 - 1 / T.drag) ** lead) * T.drag;
    const p = { x: clamp(was.puck.x + v.x * slows, -0.9, 0.9), y: Math.max(-1.7, was.puck.y + v.y * slows) };
    const d = Math.hypot(this.aim.x - p.x, this.aim.y - p.y);
    const dir = { x: (this.aim.x - p.x) / d, y: (this.aim.y - p.y) / d };
    const behind = { x: clamp(p.x - dir.x * (REACH + 0.18), -S.x, S.x), y: clamp(p.y - dir.y * (REACH + 0.18), S.low, S.high) };
    if (Math.hypot(this.at.x - behind.x, this.at.y - behind.y) > 0.05) return behind;
    this.through = { x: clamp(p.x + dir.x * 0.25 + this.roll() * skill.error * 0.3, -S.x, S.x), y: clamp(p.y + dir.y * 0.25, S.low, S.high) };
    return this.through;
  }

  private measure(v: PuckRushLiveView, s: PuckRushLiveState, dt: number): void {
    const T = this.tuning;
    const now = { puck: v.puck, plain: { x: s.x / PR_U, y: s.y / PR_U }, theirs: v.theirs, play: v.state.phase === PUCK_RUSH_LIVE_PLAY && s.phase === PUCK_RUSH_LIVE_PLAY };
    const was = this.last;
    this.last = now;
    if (!was || !was.play || !now.play) return;
    this.jumps.frames++;
    if (s.hitTick === s.tick && s.y < 0 && s.hitV > 0.03 * PR_U) this.strikes.push(this.camera.behind);
    const ticks = (dt * 60) / 1000;
    const moved = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
    const drawn = moved(now.puck, was.puck);
    const plain = moved(now.plain, was.plain);
    if (drawn > 2 * T.puckMax * ticks + 0.01) this.jumps.drawn++;
    if (plain > 2 * T.puckMax * ticks + 0.01) this.jumps.plainDrawn++;
    if (moved(now.theirs, was.theirs) > 2 * T.stickMax * ticks + 0.01) this.jumps.stick++;
    this.jumps.worst = Math.max(this.jumps.worst, drawn);
    this.jumps.plainWorst = Math.max(this.jumps.plainWorst, plain);
  }
}
