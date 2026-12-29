import { pinballArtGameForAny } from "../../../src/lib/arcade/pinball4.renderer";
import { PIN_REV_PLUNGER, pinballGameForAny, p4JackpotLit, p4RunTicks, type Pin4State } from "../../../src/lib/arcade/pinball4";
import { pinCallScore } from "../../../src/lib/arcade/pinballCalls";
import { PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER } from "../../../src/lib/arcade/pinball";
import { PINBALL_FINISH_MS } from "../../../src/lib/arcade/pinballSigned.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { decodePinballRun } from "../../../src/lib/duel/pinball";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../pinball13-deal";
import type { Scene } from "../looks-retro-b";

const draw = (s: Pin4State): Scene["draw"] => (ctx, size) => pinballArtGameForAny(PIN_REV_PLUNGER).draw(ctx, s, size);
const wins = readWins();
/** A dealt seed with the proof player's own 200-point run on it. */
export const dealt = (level: Level, n = 0) => {
  const w = wins[level][n]!;
  return { seed: w.seed, events: decodePinballRun(w.raw)!.events as ArcadeInputEvent[] };
};
/** Every state of that run; from `until` on each ball is let go as it comes up, held past its save and then let drain. */
export function run(level: Level, n = 0, until = Infinity): Pin4State[] {
  const { seed, events } = dealt(level, n);
  const by = new Map<number, ArcadeInputEvent[]>();
  for (const e of events) if (e.t < until) by.set(e.t, [...(by.get(e.t) ?? []), e]);
  const game = pinballGameForAny(PIN_REV_PLUNGER, level) as unknown as { init: (n: number) => Pin4State; step: (s: Pin4State, e: ArcadeInputEvent | null) => Pin4State; isOver: (s: Pin4State) => boolean };
  const out = [game.init(seed)];
  while (!game.isOver(out.at(-1)!)) {
    const s = out.at(-1)!, t = out.length;
    let e = by.get(t)?.[0] ?? null;
    if (t >= until) {
      const p = s.plunge!;
      // Past the ball save, then down.
      const held = s.live && s.tick - s.launchTick < 330 ? 3 : 0;
      if (s.held !== held) e = { t, k: PIN_INPUT_FLIPPERS, a: held, b: 0, c: 0, d: 0 };
      else if (!s.live && s.charge > 20) e = { t, k: PIN_INPUT_PLUNGER, a: p.pull ? p.pull : 40, b: 1, c: p.pull ? 1 : 0, d: 0 };
    }
    out.push(game.step(s, e));
  }
  return out;
}
export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const frame = (name: string, all: Pin4State[], i: number) => {
    const at = Math.max(0, Math.min(i, all.length - 1));
    out.push({ name, warm: all.slice(Math.max(0, at - 60), at).map(draw), draw: draw(all[at]!) });
  };
  const end = (name: string, all: Pin4State[], outcome: NonNullable<Scene["end"]>["outcome"], length: number) => {
    const warm = all.slice(-60, -1).map(draw);
    const last = draw(all.at(-1)!);
    for (const ms of [100, 700, 1300, 2000, 2800]) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw: last, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw: last, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw: last, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const all = run(level);
    const find = (test: (s: Pin4State, i: number) => boolean, from = 0) => Math.max(0, all.findIndex((s, i) => i > from && test(s, i)));
    frame(`${level}-start`, all, find((s) => (s.plunge?.pull ?? 0) > 20) + 2);
    frame(`${level}-mid`, all, Math.round(all.length * 0.45));
    if (level !== "normal") continue;
    frame("normal-wait", all, 30);
    frame("normal-bumper", all, find((s, i) => s.bumps > all[i - 1]!.bumps, 300) + 4);
    frame("normal-sling", all, find((s, i) => s.slings > all[i - 1]!.slings) + 4);
    frame("normal-ramp", all, find((s) => s.ride === 2 && s.rideT > 26));
    frame("normal-call", all, find((s) => !!s.call!.lit && s.call!.clock > 200 && s.live === 1 && !s.ride, 500) + 30);
    frame("normal-multi", all, find((s) => s.extras.length >= 2) + 40);
    frame("normal-jackpot", all, find((s, i) => s.jackpots > all[i - 1]!.jackpots) + 6);
    frame("normal-lit", all, find((s) => p4JackpotLit(s)) + 20);
    frame("normal-locked", all, find((s) => s.locked === 2) + 50);
    frame("normal-flip", all, find((s) => s.held === 3 && s.live === 1, 900) + 3);
    end("win", all, { result: "win" }, PINBALL_FINISH_MS.win);
    // The flippers put down from there: every ball drains.
    const lost = run("normal", 0, 1500);
    end("loss-drain", lost, { result: "loss", cause: "drain" }, PINBALL_FINISH_MS.loss.drain);
    // The clock: the same run stopped short of 150, its ticks moved to the run's end.
    const cut = find((s, i) => pinCallScore(s) > 70 && s.live === 1 && !s.ride && s.x / 256 < 300 && s.y / 256 > 300 && s.y / 256 < 480 && i % 7 === 0);
    const by = p4RunTicks(all[cut]!) - all[cut]!.tick;
    const slow = all.slice(0, cut + 1).map((s) => ({ ...s, tick: s.tick + by, bumperAt: s.bumperAt.map((n) => n + by), slingAt: s.slingAt.map((n) => n + by), spinLit: s.spinLit + by }));
    end("loss-time", slow, { result: "loss", cause: "clock" }, PINBALL_FINISH_MS.loss.clock);
  }
  return out;
}
export function film(name = "win"): Scene["draw"][] {
  return (name === "win" ? run("normal") : run("normal", 0, 1500)).map(draw);
}
