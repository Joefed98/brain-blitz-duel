import type { ArcadeGame, ArcadeInputEvent } from "../../../../src/lib/arcade/engine";
import { encodeInputEvents, TICKS_PER_SECOND } from "../../../../src/lib/arcade/engine";
import type { StagedClip, StagedDemoLog, StagedTouch } from "../../../../src/lib/demo/staged";

/** The rest of a run played in the game's own sim, with no screen: the same inputs the play screen would have logged. */
export class SimRun<S extends { tick: number }> {
  clips: StagedClip[] = [];
  private open: { caption: string; from: number; touches: StagedTouch[]; second: StagedTouch[] } | null = null;
  constructor(
    public s: S,
    public events: ArcadeInputEvent[],
    private readonly sim: ArcadeGame<S, never>,
    private readonly run: number,
  ) {}
  step(e: ArcadeInputEvent | null = null): S {
    if (e) this.events.push(e);
    return (this.s = this.sim.step(this.s, e));
  }
  to(tick: number): S {
    while (this.s.tick < tick && !this.sim.isOver(this.s)) this.step();
    return this.s;
  }
  touch(kind: 0 | 1 | 2, x: number, y: number, thumb: "touches" | "second" = "touches"): void {
    if (!this.open) return;
    const r = (v: number) => Math.round(v * 1e5) / 1e5;
    this.open[thumb].push([kind, this.at(), r(x), r(y)] as StagedTouch);
  }
  at = (): number => Math.round(((this.s.tick - this.open!.from) * 10_000) / TICKS_PER_SECOND) / 10;
  start(caption: string): void {
    this.open = { caption, from: this.s.tick, touches: [], second: [] };
  }
  end(hangMs = 0): void {
    const { caption, from, touches, second } = this.open!;
    this.clips.push({ caption, ms: Math.round(this.at() + hangMs), touches, ...(second.length ? { second } : {}), run: this.run, from });
    this.open = null;
  }
  /** Puts the run and its clips in a recorded log. */
  into(log: StagedDemoLog, seed: number): void {
    const runs = log.runs!;
    runs[this.run] = `${seed}|0|${encodeInputEvents(this.events)}|${this.s.tick}|`;
    log.clips.push(...this.clips);
  }
}
