/**
 * Signature-mechanics gallery 1 (18 Dec 2026, a design tool, not a check, never imported by the app).
 *
 * Draws each game's real arena with its own live renderer in Node (@napi-rs/canvas, the Retro gallery's kit
 * scripts/retro-render-lib.ts installs the browser globals), from the skill-band bot's run at the room-dealt stamp.
 * These are the "today" pictures; mock.ts draws the new versions on top of the same frames.
 */
import { createCanvas } from "../../../../scripts/retro-render-lib";

// The Action renderers cache layers on document.createElement("canvas").
Object.defineProperty(globalThis, "document", {
  configurable: true,
  value: {
    createElement: (tag: string) => (tag === "canvas" ? createCanvas(1, 1) : { style: {}, setAttribute() {}, appendChild() {} }),
    createTextNode: () => ({}),
    head: { appendChild() {} },
    documentElement: { dataset: {}, style: {}, classList: { contains: () => false, add() {}, remove() {} } },
    body: { appendChild() {}, style: {} },
    getElementsByTagName: () => [{ appendChild() {} }],
    fonts: { ready: Promise.resolve(), check: () => true },
  },
});

export const GAMES = ["skyline", "hover", "flip", "cross", "breaker", "ricochet"] as const;
export type Game = (typeof GAMES)[number];

export const FIELD: Record<Game, string> = {
  skyline: "skylineRev",
  hover: "hoverRev",
  flip: "flipRev",
  cross: "crossRev",
  breaker: "brkRev",
  ricochet: "ricoRev",
};

type Draw = (ctx: CanvasRenderingContext2D, state: unknown, size: { width: number; height: number }) => void;

export async function artFor(game: Game, rev: number, level?: string): Promise<{ draw: Draw; worldH: number }> {
  const m = async (p: string) => (await import(`../../../../src/lib/arcade/${p}`)) as Record<string, any>;
  switch (game) {
    case "skyline":
      return { draw: (await m("skyline.renderer")).skylineArtGame.draw, worldH: (await m("skyline")).skylineWorldHFor(rev) };
    case "hover":
      return { draw: (await m("hover.renderer")).hoverArtGame.draw, worldH: (await m("hover")).hoverWorldHFor(rev) };
    case "flip":
      return { draw: (await m("flipArt.renderer")).flipArtGameFor(rev, level).draw, worldH: (await m("flip")).flipWorldHFor(rev) };
    case "cross":
      return { draw: (await m("cross.renderer")).crossArtGameFor(rev).draw, worldH: (await m("cross")).crossWorldHFor(rev) };
    case "breaker": {
      const b = await m("breaker");
      const w = b.breakerWorldWFor(rev);
      return { draw: (await m("breaker.renderer")).breakerArtGameFor(rev).draw, worldH: Math.round((b.breakerWorldHFor(rev) * 390) / w) };
    }
    case "ricochet":
      return { draw: (await m("ricochetNinja.renderer")).moonArtGameFor(rev, level).draw, worldH: (await m("ricochetNinja")).NINJA_WORLD_H };
  }
}

export interface Run {
  game: Game;
  rev: number;
  seed: number;
  states: any[];
  runTicks: number;
}

/** A bot's run at the room-dealt stamp, every state kept (states are small). */
export async function botRun(game: Game, opts: { level?: string; seedIndex?: number } = {}): Promise<Run> {
  const { GAME_BY_TYPE } = await import("../../../../scripts/arcade-skill-bands/games");
  const { Human } = await import("../../../../scripts/arcade-skill-bands/human");
  const { generatePuzzle } = await import("../../../../src/lib/duel/generate.server");
  const spec = GAME_BY_TYPE.get(game as never)!;
  const puzzle = generatePuzzle(game as never) as unknown as Record<string, number>;
  const rev = puzzle[FIELD[game]]!;
  const seed = spec.seedFor(opts.seedIndex ?? 0);
  const g = spec.gameFor(rev, seed);
  const { bot } = (await import(`../../../../scripts/arcade-skill-bands/bots/${game}`)) as { bot: (ctx: unknown) => { events?: { t: number }[]; taps?: number[] } };
  const out = bot({ game: g, seed, rev, human: new Human(game as never, seed, (opts.level ?? "near") as never), fixes: true });
  const by = new Map((out.events ?? []).map((e) => [e.t, e]));
  const taps = new Set(out.taps ?? []);
  let s = g.init(seed) as { tick: number };
  const states = [s];
  while (!g.isOver(s as never) && s.tick < g.runTicks + 600) {
    s = g.step(s as never, (spec.taps ? taps.has(s.tick + 1) : (by.get(s.tick + 1) ?? null)) as never) as { tick: number };
    states.push(s);
  }
  return { game, rev, seed, states, runTicks: g.runTicks };
}

export { createCanvas };

if (import.meta.main) {
  const { writeFileSync, mkdirSync } = await import("node:fs");
  const out = process.argv[2] ?? "/tmp/sig-today";
  mkdirSync(out, { recursive: true });
  for (const game of (process.argv.slice(3).length ? process.argv.slice(3) : GAMES) as Game[]) {
    const run = await botRun(game);
    const art = await artFor(game, run.rev);
    const s = run.states[Math.floor(run.states.length * 0.4)];
    const c = createCanvas(390 * 2, art.worldH * 2);
    const ctx = c.getContext("2d") as unknown as CanvasRenderingContext2D;
    ctx.scale(2, 2);
    art.draw(ctx, s, { width: 390, height: art.worldH });
    writeFileSync(`${out}/${game}.png`, c.toBuffer("image/png"));
    console.log(game, "rev", run.rev, "ticks", run.states.length, "runTicks", run.runTicks, "h", art.worldH, "keys", Object.keys(s).slice(0, 40).join(","));
  }
}
