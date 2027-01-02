import { rallyArtGame } from "../../../src/lib/arcade/rally.renderer";
import { rallyGameFor, RALLY_RUN_TICKS, type RallyState } from "../../../src/lib/arcade/rally";
import { RALLY_REV_BUILD } from "../../../src/lib/arcade/rallyAttack";
import { RALLY_FINISH_MS } from "../../../src/lib/arcade/rallyTable.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { decodeRallyRun } from "../../../src/lib/duel/rally";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins18 as readWins } from "../../rally18-deal";
import type { Scene } from "../looks-retro-b";

const draw = (s: RallyState): Scene["draw"] => (ctx, size) => rallyArtGame.draw(ctx, s, size);
const wins = readWins();
/** A dealt seed with the proof player's own 200-point run on it. */
export const dealt = (level: Level, n = 0) => {
  const w = wins[level][n]!;
  return { seed: w.seed, events: decodeRallyRun(w.raw)!.events as ArcadeInputEvent[] };
};
/** Every state of that run; from `until` on, `then` aims the paddle (null: leave it). */
export function run(level: Level, n = 0, until = Infinity, then: (s: RallyState) => number | null = () => null): RallyState[] {
  const { seed, events } = dealt(level, n);
  const by = new Map(events.filter((e) => e.t < until).map((e) => [e.t, e]));
  const game = rallyGameFor(RALLY_REV_BUILD, level);
  const out = [game.init(seed)];
  while (!game.isOver(out.at(-1)!)) {
    const t = out.length;
    const a = t >= until ? then(out.at(-1)!) : null;
    out.push(game.step(out.at(-1)!, a === null ? (by.get(t) ?? null) : { t, k: 1, a, b: 0, c: 0, d: 0 }));
  }
  return out;
}
/** The paddle kept away from the blue ball, under the gold one. */
const dodge = (s: RallyState) => (s.x / 256 > 210 ? 90 : 330);
export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const frame = (name: string, all: RallyState[], i: number) => {
    const at = Math.max(0, Math.min(i, all.length - 1));
    out.push({ name, warm: all.slice(Math.max(0, at - 60), at).map(draw), draw: draw(all[at]!) });
  };
  const end = (name: string, all: RallyState[], outcome: NonNullable<Scene["end"]>["outcome"], length: number) => {
    const warm = all.slice(-60, -1).map(draw);
    const last = draw(all.at(-1)!);
    for (const ms of [100, 700, 1300, 2000, 2800]) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw: last, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw: last, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw: last, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const all = run(level);
    const find = (test: (s: RallyState) => boolean, from = 0) => Math.max(0, all.findIndex((s, i) => i > from && test(s)));
    frame(`${level}-start`, all, 40);
    frame(`${level}-setup`, all, find((s) => s.atk!.setups === 2) + 5);
    frame(`${level}-late`, all, all.length - 200);
    if (level !== "normal") continue;
    const done = find((s) => s.atk!.standards + s.atk!.difficults === 2);
    frame("normal-finish", all, done + 6);
    frame("normal-lit", all, done - 20);
    frame("normal-spin", all, find((s) => Math.abs(s.spin ?? 0) > 30 && s.vy < 0) + 16);
    frame("normal-wall", all, find((s) => s.vx * (all[s.tick - 1]?.vx ?? s.vx) < 0 && s.y / 256 > 250 && s.y / 256 < 600, 1900) + 8);
    end("win", all, { result: "win" }, RALLY_FINISH_MS.win);
    const lost = run("normal", 0, 1500, dodge);
    frame("normal-lost", lost, lost.findIndex((s) => s.lives === 2) + 6);
    frame("normal-serve", lost, lost.findIndex((s) => s.lives === 2) + 50);
    end("loss-drain", lost, { result: "loss", cause: "drain" }, RALLY_FINISH_MS.loss.drain);
    // The clock: the same run stopped short of 150, its ticks moved to the minute's end.
    const cut = find((s) => s.atk!.setups === 3) + 30;
    const by = RALLY_RUN_TICKS - all[cut]!.tick;
    const slow = all.slice(0, cut + 1).map((s) => ({ ...s, tick: s.tick + by, placeAt: (s.placeAt ?? 0) + by, struckTick: (s.struckTick ?? 0) + by }));
    end("loss-time", slow, { result: "loss", cause: "clock" }, RALLY_FINISH_MS.loss.clock);
  }
  return out;
}
export function film(name = "win"): Scene["draw"][] {
  return (name === "win" ? run("normal") : run("normal", 0, 1500, dodge)).map(draw);
}
