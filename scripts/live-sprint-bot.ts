/** A scripted runner for Hundred Metres live: a steady thumb with a wobble, a jump at each hurdle and a dip at the line, from what its phone shows. */
import { SPRINT_DISTANCE_MM, SPRINT_AIR_MS } from "../src/lib/duel/sprint";
import { CrowdPhone } from "../src/lib/live/crowd/phone";
import { sprintLiveGame, sprintPress, type RaceState } from "../src/lib/live/games/sprint/race";
import type { SprintInputKind } from "../src/lib/duel/sprint";
import type { CrowdBot } from "./live-crowd-sim";
import { simRandom } from "./live-field-sim";

export class SprintBot implements CrowdBot<RaceState> {
  readonly phone = new CrowdPhone(sprintLiveGame);
  presses = 0;
  private next = 0;
  private side: SprintInputKind = "L";
  private jumped = -1;
  private dipped = false;
  private steps = 0;
  private readonly below: (n: number) => number;
  /** `gap`: ms between steps; `wobble`: how far off a step may be, ms; `aim`: how far from the middle a jump may be, mm; `trip`: the same foot twice on the third step. */
  constructor(seed: number, private readonly o: { gap: number; wobble: number; aim: number; trip?: boolean }) {
    this.below = simRandom(seed);
  }
  private off(most: number): number {
    return most ? this.below(2 * most + 1) - most : 0;
  }
  private press(kind: SprintInputKind, now: number): void {
    this.phone.input(...sprintPress(kind, this.phone.time(now)), now);
    this.presses++;
  }
  frame(now: number): void {
    const { phone } = this;
    if (phone.phase !== "playing" || !phone.playing) return;
    const race = phone.frames(now).at(-1)!;
    const me = race.lanes[phone.seat];
    const ms = (phone.time(now) * 1000) / 60;
    if (!me || me.time || ms < race.goMs + 180) return;
    const pos = me.pos100 / 100;
    const k = me.hurdles.findIndex((h) => h === 0);
    const h = race.hurdles[k];
    if (h !== undefined && k > this.jumped && pos >= h - (race.far + race.near) / 2 + this.off(this.o.aim)) {
      this.jumped = k;
      this.press("J", now);
      this.next = ms + SPRINT_AIR_MS + this.o.gap / 2;
    } else if (!this.dipped && pos > SPRINT_DISTANCE_MM - 1_000) {
      this.dipped = true;
      this.press("D", now);
    } else if (ms >= this.next && ms >= me.air) {
      this.press(this.side, now);
      if (++this.steps !== 2 || !this.o.trip) this.side = this.side === "L" ? "R" : "L";
      this.next = Math.max(ms, this.next) + this.o.gap + this.off(this.o.wobble);
    }
  }
}

/** Sixteen people, from quick to slow. */
export const sprintField = (n: number, seed: number): SprintBot[] =>
  Array.from({ length: n }, (_, i) => new SprintBot(seed * 100 + i, { gap: 145 + i * 6, wobble: 6 + (i % 5) * 7, aim: 100 + (i % 4) * 250 }));
