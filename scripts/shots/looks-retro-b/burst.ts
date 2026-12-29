import { burstArtGameFor } from "../../../src/lib/arcade/burst.renderer";
import type { BurstState } from "../../../src/lib/arcade/burst";
import { BURST_REV_FUSION } from "../../../src/lib/arcade/burstFusion";
import { BURST_FINISH_MS } from "../../../src/lib/arcade/burstChamber.renderer";
import type { Level } from "../../../src/lib/levels/levels";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { decodeBurstRun } from "../../../src/lib/duel/burst";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { playFusion } from "../../burst-fusion-player";
import { roomSeed } from "../../arcade-skill-bands/games";
import type { Scene } from "../looks-retro-b";

const art = (level: Level) => burstArtGameFor(BURST_REV_FUSION, level);
const draw = (level: Level, s: BurstState): Scene["draw"] => (ctx, size) => art(level).draw(ctx, s, size);

/** The player's own inputs on a seed (kept on disk: it takes a while to find them). */
export function inputs(level: Level, seed: number): ArcadeInputEvent[] {
  const dir = ".shots/looks-retro-b";
  const file = `${dir}/burst-${level}-${seed}.txt`;
  mkdirSync(dir, { recursive: true });
  if (!existsSync(file)) writeFileSync(file, (playFusion(seed, level, 6) ?? playFusion(seed, level, 24))!.raw);
  return decodeBurstRun(readFileSync(file, "utf8"))!.events as ArcadeInputEvent[];
}
/** Every state of a run: the player's own, cut short at `until` (then left to the clock, or its lives). */
export function run(level: Level, seed: number, until = Infinity): BurstState[] {
  const events = inputs(level, seed).filter((e) => e.t < until);
  const by = new Map(events.map((e) => [e.t, e]));
  const game = art(level);
  const out = [game.init(seed)];
  while (!game.isOver(out.at(-1)!)) out.push(game.step(out.at(-1)!, by.get(out.length) ?? null));
  return out;
}
export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const frame = (name: string, level: Level, all: BurstState[], i: number) => {
    const at = Math.min(i, all.length - 1);
    out.push({ name, warm: all.slice(Math.max(0, at - 40), at).map((s) => draw(level, s)), draw: draw(level, all[at]!) });
  };
  const end = (name: string, level: Level, all: BurstState[], outcome: NonNullable<Scene["end"]>["outcome"], length: number) => {
    const warm = all.slice(-40, -1).map((s) => draw(level, s));
    const last = draw(level, all.at(-1)!);
    for (const ms of [100, 700, 1300, 2000, 2600]) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw: last, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw: last, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw: last, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  const seed = roomSeed(0);
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const all = run(level, seed);
    frame(`${level}-start`, level, all, 90);
    const find = (test: (s: BurstState) => boolean, from = 0) => Math.max(0, all.findIndex((s, i) => i >= from && test(s)));
    frame(`${level}-beam`, level, all, find((s) => s.wave === 4 && s.balls.length >= 4 && (s.shots[0]?.top ?? 1e9) < 420 * 256));
    frame(`${level}-hit`, level, all, find((s) => s.wave === 4 && s.balls.length >= 4 && s.tick === s.popTick) + 4);
    frame(`${level}-shield`, level, all, find((s) => s.shield > 0 && s.balls.length > 2) + 6);
    frame(`${level}-boss`, level, all, find((s) => s.wave === 5) + 60);
    if (level === "normal") {
      frame("normal-fuse", level, all, find((s) => s.fu!.fuseAt === s.tick) + 6);
      // The runs whose last moment stands nearest the middle of the chamber, as the signed pictures have it.
      const off = (s: BurstState, py = 0) => Math.abs(s.x / 256 - 195) + (py ? Math.abs(s.popX / 256 - 195) + Math.abs(s.popY / 256 - py) / 2 : 0);
      const near = (runs: BurstState[][], py = 0) => runs.reduce((a, b) => (off(b.at(-1)!, py) < off(a.at(-1)!, py) ? b : a));
      end("win", level, near([0, 1, 3, 4, 5, 6].map((i) => run(level, roomSeed(i))), 300), { result: "win" }, BURST_FINISH_MS.win);
      const hurt = near([500, 600, 700, 800, 900, 1000, 1100, 1200, 1300].map((t) => run(level, seed, t)).filter((r) => r.at(-1)!.ended === 2));
      const lost = hurt.findIndex((s) => s.lives < s.fu!.lv.lives);
      frame("normal-lost", level, hurt, lost + 8);
      end("loss-impact", level, hurt, { result: "loss", cause: "impact" }, BURST_FINISH_MS.loss.impact);
      // The clock's finish, on the same run as it stood before the last life went.
      const late = hurt.slice(0, Math.max(60, lost - 30));
      end("loss-time", level, [...late, { ...late.at(-1)!, tick: late.at(-1)!.tick + 1, ended: 1, endedTick: late.at(-1)!.tick + 1 }], { result: "loss", cause: "clock" }, BURST_FINISH_MS.loss.clock);
    }
  }
  return out;
}
/** The player's own run, tick by tick, for the clip. */
export function film(name = "win"): Scene["draw"][] {
  const seed = roomSeed(0);
  return (name === "loss" ? run("normal", seed, 700) : run("normal", seed)).map((s) => draw("normal", s));
}
