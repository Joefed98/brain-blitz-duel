/** Rally live's scripted player: it steers by what is drawn, at a human's speed, and aims badly now and then. */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FieldPhone } from "../src/lib/live/field/phone";
import { RALLY_LIVE_W, rallyLiveTurn, rallyLiveWith, type RallyLiveState } from "../src/lib/live/games/rally/game";
import { RALLY_LIVE_TUNING, type RallyLiveTuning } from "../src/lib/live/games/rally/tuning";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import { simRandom, type SimBot } from "./live-field-sim";

/** Px it moves a tick at most, and how far off centre it aims at worst (past 55 it misses). */
export interface Skill {
  speed: number;
  error: number;
}

export class RallyBot implements SimBot<RallyLiveState> {
  readonly phone: FieldPhone<RallyLiveState>;
  readonly camera: RallyLiveCamera;
  /** Moves of the drawn ball over twice its own speed: how many, and the longest, px. The same for a drawing without the camera. */
  jumps = { drawn: 0, worst: 0, plainDrawn: 0, plainWorst: 0 };
  private readonly below: (n: number) => number;
  private at = 210;
  private aim = 0;
  private rally = -1;
  private last: { x: number; y: number; px: number; py: number; points: number; resting: boolean } | null = null;

  constructor(seed: number, private readonly skill: Skill, tuning: RallyLiveTuning = RALLY_LIVE_TUNING) {
    this.phone = new FieldPhone(rallyLiveWith(tuning));
    this.camera = new RallyLiveCamera(this.phone, tuning);
    this.below = simRandom(seed * 7 + 1);
  }

  frame(now: number, dt: number): void {
    const { phone, skill } = this;
    const frames = phone.frames(now);
    const v = phone.phase === "playing" ? this.camera.view(now, frames) : null;
    if (!v) return void (this.last = null);
    const raw = frames[frames.length - 1]!;
    const s = phone.seat === 1 ? rallyLiveTurn(raw) : raw;
    this.measure(v, s);
    if (s.rally !== this.rally) {
      this.rally = s.rally;
      this.aim = this.below(2 * skill.error + 1) - skill.error;
    }
    // A human watches the ball drawn, and only moves for one that is coming.
    const target = s.vy > 0 ? v.x + this.aim : 210;
    const reach = (skill.speed * dt * 60) / 1000;
    const next = Math.round(this.at + Math.max(-reach, Math.min(reach, target - this.at)));
    if (next !== this.at) phone.input(ARCADE_INPUT_DRAG, [phone.seat === 1 ? RALLY_LIVE_W - next : next], now);
    this.at = next;
  }

  private measure(v: { x: number; y: number; resting: boolean }, s: RallyLiveState): void {
    const now = { x: v.x, y: v.y, px: s.x / 256, py: s.y / 256, points: s.points[0] + s.points[1], resting: v.resting || s.serveAt > 0 };
    const was = this.last;
    this.last = now;
    if (!was || was.resting || now.resting || was.points !== now.points) return;
    const fair = (2 * s.speed) / 256;
    const drawn = Math.hypot(now.x - was.x, now.y - was.y);
    const plain = Math.hypot(now.px - was.px, now.py - was.py);
    if (drawn > fair) this.jumps.drawn++;
    if (plain > fair) this.jumps.plainDrawn++;
    this.jumps.worst = Math.max(this.jumps.worst, drawn);
    this.jumps.plainWorst = Math.max(this.jumps.plainWorst, plain);
  }
}
