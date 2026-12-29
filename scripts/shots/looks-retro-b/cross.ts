import { crossArtGameFor } from "../../../src/lib/arcade/cross.renderer";
import { crossGameFor, type CrossState } from "../../../src/lib/arcade/cross";
import { CROSS_REV_CARGO } from "../../../src/lib/arcade/crossCargo";
import { CROSS_FINISH_MS } from "../../../src/lib/arcade/crossDocks.renderer";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { Level } from "../../../src/lib/levels/levels";
import { bestOrder, playRoutes, routeTable } from "../../cross-cargo-routes";
import { roomSeed } from "../../arcade-skill-bands/games";
import type { Scene } from "../looks-retro-b";

const art = crossArtGameFor(CROSS_REV_CARGO);
const draw = (s: CrossState): Scene["draw"] => (ctx, size) => art.draw(ctx, s, size);

const found = new Map<string, ArcadeInputEvent[]>();
export function inputs(level: Level, seed: number): ArcadeInputEvent[] {
  const id = `${level}:${seed}`;
  if (!found.has(id)) {
    const table = routeTable(seed, level);
    const best = bestOrder(table)!;
    found.set(id, playRoutes(seed, level, best.order.map((bay, k) => table[k]![bay]!)).events);
  }
  return found.get(id)!;
}
/** Every state of the route player's run; from `until` on, `then` plays (null: stand still). */
export function run(level: Level, seed: number, until = Infinity, then: (s: CrossState) => number | null = () => null): CrossState[] {
  const by = new Map(inputs(level, seed).filter((e) => e.t < until).map((e) => [e.t, e]));
  const game = crossGameFor(CROSS_REV_CARGO, level);
  const out = [game.init(seed)];
  while (!game.isOver(out.at(-1)!)) {
    const t = out.length;
    const a = t >= until ? then(out.at(-1)!) : null;
    out.push(game.step(out.at(-1)!, a === null ? (by.get(t) ?? null) : { t, k: 5, a, b: 0, c: 0, d: 0 }));
  }
  return out;
}
export async function scenes(): Promise<Scene[]> {
  const out: Scene[] = [];
  const frame = (name: string, all: CrossState[], i: number) => {
    const at = Math.max(0, Math.min(i, all.length - 1));
    out.push({ name, warm: all.slice(Math.max(0, at - 60), at).map(draw), draw: draw(all[at]!) });
  };
  const end = (name: string, all: CrossState[], outcome: NonNullable<Scene["end"]>["outcome"], length: number) => {
    const warm = all.slice(-60, -1).map(draw);
    const last = draw(all.at(-1)!);
    for (const ms of [100, 700, 1300, 2000, 2800]) out.push({ name: `${name}-${String(ms).padStart(4, "0")}`, warm, draw: last, end: { outcome, ms, length } });
    out.push({ name: `${name}-sign`, warm, draw: last, end: { outcome, ms: 1200, length: 1600, phase: "marquee" } });
    out.push({ name: `${name}-box`, warm, draw: last, end: { outcome, ms: 0, length: 0, phase: "box" } });
  };
  const seed = roomSeed(0);
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const all = run(level, seed);
    const find = (test: (s: CrossState) => boolean) => Math.max(0, all.findIndex(test));
    frame(`${level}-start`, all, 20);
    frame(`${level}-ride`, all, find((s) => s.crossings === 2 && !!s.riding && s.lane === 6 && s.cargo!.carrying >= 0) + 4);
    frame(`${level}-traffic`, all, find((s) => s.crossings === 1 && s.lane === 11) + 3);
    if (level === "normal") {
      frame("normal-hop", all, find((s) => s.hop === 3 && s.lane === 3));
      frame("normal-dock", all, find((s) => s.crossings === 3) + 10);
      end("win", all, { result: "win" }, CROSS_FINISH_MS.win);
      // The clock: stood on the second deck with the last cargo.
      const at = find((s) => s.crossings === 4 && s.lane === 9);
      const late = all.slice(0, at + 20);
      end("loss-time", [...late, { ...late.at(-1)!, tick: late.at(-1)!.tick + 1, endedTick: late.at(-1)!.tick + 1 }], { result: "loss", cause: "clock" }, CROSS_FINISH_MS.loss.clock);
      // A ship: up into the traffic and stay; open space: off the end of a ship.
      const last = (s: CrossState): CrossState => ({ ...s, lives: s.crossings === 4 ? 1 : s.lives });
      const cut = (rowFrom: number, move: (s: CrossState) => number | null) => {
        const game = crossGameFor(CROSS_REV_CARGO, "normal");
        const list = all.slice(0, find((s) => s.crossings === 4 && s.lane === rowFrom && s.hop === 0) + 8);
        while (!game.isOver(list.at(-1)!)) {
          const a = move(list.at(-1)!);
          list.push(game.step(last(list.at(-1)!), a === null ? null : { t: list.length, k: 5, a, b: 0, c: 0, d: 0 }));
        }
        return list;
      };
      const hit = cut(9, (s) => (s.lane < 11 && s.hop === 0 && s.tick % 9 === 0 ? 0 : null));
      frame("normal-hit", run("normal", seed, all.length, () => null), 0);
      end("loss-traffic", hit, { result: "loss", cause: "traffic" }, CROSS_FINISH_MS.loss.traffic);
      const off = cut(6, (s) => (s.hop === 0 && s.lane >= 5 && s.lane < 9 && s.tick % 3 === 0 ? 2 : null));
      end("loss-gap", off, { result: "loss", cause: "gap" }, CROSS_FINISH_MS.loss.gap);
      // The same two with lives to spare.
      const spare = (list: CrossState[]) => {
        const game = crossGameFor(CROSS_REV_CARGO, "normal");
        const i = list.length - 2;
        const more = list.slice(0, i);
        more.push({ ...list[i]!, lives: 3 });
        for (let k = 0; k < 90; k++) more.push(game.step(more.at(-1)!, null));
        return { more, i };
      };
      const a = spare(hit);
      frame("normal-lost-ship", a.more, a.i + 14);
      frame("normal-back", a.more, a.i + 50);
      const b = spare(off);
      frame("normal-lost-gap", b.more, b.i + 18);
    }
  }
  return out.filter((s) => s.name !== "normal-hit");
}
export function film(name = "win"): Scene["draw"][] {
  const seed = roomSeed(0);
  return (name === "win" ? run("normal", seed) : run("normal", seed, 900, (s) => (s.hop === 0 && s.tick % 10 === 0 ? 0 : null))).map(draw);
}
