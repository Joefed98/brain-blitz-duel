import { wavefrontArtGameFor } from "../../../src/lib/arcade/wavefront.renderer";
import { wavefrontGameFor, type WavState } from "../../../src/lib/arcade/wavefront";
import { ATK_BARRICADE, ATK_VOLLEY, WAV_REV_FLEET } from "../../../src/lib/arcade/wavefrontFleet";
import { WAVEFRONT_FINISH_MS } from "../../../src/lib/arcade/wavefrontSigned.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { decodeWavefrontRun } from "../../../src/lib/duel/wavefront";
import type { Level } from "../../../src/lib/levels/levels";
import { readWins } from "../../wavefront19-deal";
import type { Scene } from "../looks-retro-b";

const draw = (s: WavState): Scene["draw"] => (ctx, size) => wavefrontArtGameFor(WAV_REV_FLEET, "normal").draw(ctx, s, size);
const wins = readWins();
/** A dealt seed with the proof player's own 200-point run on it. */
export const dealt = (level: Level, n = 0) => {
  const w = wins[level][n]!;
  return { seed: w.seed, events: decodeWavefrontRun(w.raw)!.events as ArcadeInputEvent[] };
};
/** Every state of that run; from `until` on the ship is let go, or sent where `then` says. */
export function run(level: Level, n = 0, until = Infinity, then: (s: WavState) => number | null = () => null): WavState[] {
  const { seed, events } = dealt(level, n);
  const by = new Map(events.filter((e) => e.t < until).map((e) => [e.t, e]));
  const game = wavefrontGameFor(WAV_REV_FLEET, level);
  const out = [game.init(seed)];
  while (!game.isOver(out.at(-1)!)) {
    const t = out.length;
    const a = t >= until ? then(out.at(-1)!) : null;
    out.push(game.step(out.at(-1)!, a === null ? (by.get(t) ?? null) : { t, k: 1, a, b: 0, c: 0, d: 0 }));
  }
  return out;
}
/** A formation brought down to the line: a real wave's state, its ships a step above it. */
function breach(all: WavState[]): WavState[] {
  const game = wavefrontGameFor(WAV_REV_FLEET, "normal");
  const at = all.findIndex((s) => s.fleet!.stage === 4 && s.tick > s.fleet!.from + 200);
  const s0 = structuredClone(all[at]!);
  const low = Math.max(...s0.shapes.map((c, i) => (c ? s0.fleet!.slots[i]![1] : 0)));
  s0.fy = 714 - 36 - low - 1;
  s0.lives = 2;
  s0.invuln = 9999;
  const out = [s0];
  while (!game.isOver(out.at(-1)!)) out.push(game.step(out.at(-1)!, null));
  return out;
}
export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const frame = (name: string, all: WavState[], i: number) => {
    const at = Math.max(0, Math.min(i, all.length - 1));
    out.push({ name, warm: all.slice(Math.max(0, at - 60), at).map(draw), draw: draw(all[at]!) });
  };
  const end = (name: string, all: WavState[], outcome: NonNullable<Scene["end"]>["outcome"], length: number) => {
    const warm = all.slice(-60, -1).map(draw);
    const last = draw(all.at(-1)!);
    for (const ms of [100, 700, 1300, 2000, 2800]) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw: last, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw: last, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw: last, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const all = run(level);
    const find = (test: (s: WavState) => boolean) => Math.max(0, all.findIndex(test));
    const stage = (n: number, t: number) => find((s) => s.fleet!.stage === n && s.tick >= s.fleet!.from + t);
    frame(`${level}-start`, all, stage(0, 20));
    frame(`${level}-wave4`, all, stage(4, 130));
    frame(`${level}-mothership`, all, stage(6, 60));
    if (level !== "normal") continue;
    frame("normal-wave2", all, stage(1, 90));
    frame("normal-wave3", all, stage(2, 60));
    frame("normal-gunship", all, stage(3, 40));
    frame("normal-wave5", all, stage(5, 40));
    frame("normal-heavy", all, find((s) => s.fleet!.stage >= 4 && s.bolts.some((b) => !!b.hv && b.y < 420 * 256)));
    frame("normal-volley", all, find((s) => s.fleet!.warn?.k === ATK_VOLLEY && s.tick > s.fleet!.warn.from + 26));
    frame("normal-barricade", all, find((s) => s.fleet!.warn?.k === ATK_BARRICADE && s.tick > s.fleet!.warn.from + 26));
    frame("normal-dive", all, find((s) => s.fleet!.stage === 4 && (s.divers ?? []).some((d) => d.t > 60 && d.t < 150)));
    frame("normal-saucer", all, find((s) => s.saucerDir !== 0 && s.saucerX > 150 * 256 && s.saucerX < 230 * 256));
    frame("normal-core", all, all.length - 90);
    end("win", all, { result: "win" }, WAVEFRONT_FINISH_MS.win);
    end("loss-line", breach(all), { result: "loss", cause: "line" }, WAVEFRONT_FINISH_MS.loss.line!);
    const dead = run("normal", 0, stage(4, 30), () => 195);
    end("loss-ship", dead, { result: "loss", cause: "ship" }, WAVEFRONT_FINISH_MS.loss.ship!);
    // The clock: the same run stopped in its fourth wave, its ticks moved to the end of the 90 seconds.
    const cut = stage(4, 170);
    const by = 5400 - all[cut]!.tick;
    const slow = all.slice(0, cut + 1).map((s, i) => ({ ...s, tick: s.tick + by, ended: i === cut ? 1 : 0, bursts: s.bursts.map((b) => ({ ...b, t: b.t + by })), fleet: { ...s.fleet!, hitTick: s.fleet!.hitTick + by, warn: null } }));
    end("loss-time", slow, { result: "loss", cause: "clock" }, WAVEFRONT_FINISH_MS.loss.clock!);
  }
  return out;
}
export function film(): Scene["draw"][] {
  return run("normal").map(draw);
}
