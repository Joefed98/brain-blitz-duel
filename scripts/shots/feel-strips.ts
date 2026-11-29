/**
 * Game-feel review strips (lane C, 29 Nov 2026; a design tool, not a check). For each canvas pilot (Breaker, Gemstone,
 * High Rise, Summit) it plays the game's intro example deal with its Elite skill-band bot in Node, draws every frame
 * through the game's real renderer (@napi-rs/canvas, a 60 fps presentation clock) and saves the frames round two moments:
 *
 *   <out>/<game>-moment-<w>-<tag>.png   the first mid-run moment the feel adds particles to (never a hold)
 *   <out>/<game>-end-<w>-<tag>.png      the run's end (the only hold; frames after it are the stage redrawing its
 *                                       last state, numbered "frame n")
 *
 * tag "before": the feel off (as main draws it); "after": the pilot's feel on. HELD marks a frame the hit-stop holds. Widths 375 and 390 are the arena boxes of the 375×667 and 390×844 phones; the canvas is the
 * same in dark and light (the light theme reaches only the navigation).
 *
 *   bun scripts/shots/feel-strips.ts [--out=<dir>] [--games=breaker,matchup,skyline,tripeaks] [--level=elite]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas, Path2D as NapiPath2D } from "@napi-rs/canvas";

(globalThis as any).Path2D ??= NapiPath2D;
// Offscreen caches (the card felt, sprites) on @napi-rs/canvas, as arcade-fx-check does.
class Surface {
  constructor(w: number, h: number) {
    return createCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  }
}
Object.defineProperty(globalThis, "OffscreenCanvas", { configurable: true, value: Surface });
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? ".shots/feel";
const GAMES_WANTED = (arg("games") ?? "breaker,matchup,skyline,tripeaks").split(",");
const LEVEL = (arg("level") ?? "elite") as any;

const fx = await import("../../src/lib/arcade/arcadeFx.renderer");
const { forceFeelLive } = await import("../../src/lib/feel/live");
const { noteRunEnd, resetRunEndForTest } = await import("../../src/lib/feel/runEnd");
const { GAMES } = await import("../arcade-skill-bands/games");
const { Human } = await import("../arcade-skill-bands/human");
const { LIVE_BANDS } = await import("../../src/lib/arcade/liveBands");
const { exampleFor } = await import("../shots/examples");
const { breakerArtGameFor } = await import("../../src/lib/arcade/breaker.renderer");
const { matchupArtGame } = await import("../../src/lib/arcade/matchup.renderer");
const { skylineArtGame } = await import("../../src/lib/arcade/skyline.renderer");
const { tripeaksArtGame } = await import("../../src/lib/arcade/cards/tripeaks.renderer");

const ART: Record<string, (rev: number | null) => { draw: (ctx: any, state: any, size: any) => void }> = {
  breaker: (rev) => breakerArtGameFor(rev),
  matchup: () => matchupArtGame,
  skyline: () => skylineArtGame,
  tripeaks: (rev) => tripeaksArtGame(undefined, rev),
};
const BOX: Record<number, number> = { 375: 551, 390: 728 };
const BEFORE = 3;
const AFTER = 9;

let clock = 0;
fx.setArcadeFxClock(() => clock);
fx.setArcadeFxHoldCanvas(() => createCanvas(1, 1) as any);
mkdirSync(OUT, { recursive: true });

for (const type of GAMES_WANTED) {
  const spec = GAMES.find((g: any) => g.type === type) as any;
  const bot = (await import(`../arcade-skill-bands/bots/${type}.ts`)).bot;
  const puzzle = exampleFor(type as any) as Record<string, unknown>;
  const seed = Number(puzzle.seed);
  const field = (LIVE_BANDS as any)[type]?.field;
  const rev = field && typeof puzzle[field] === "number" ? (puzzle[field] as number) : null;
  const game = spec.gameFor(rev, seed);
  const out = bot({ game, seed, rev, human: new Human(type, seed, LEVEL), fixes: true });
  const byTick = new Map((out.events ?? []).map((e: any) => [e.t, e]));
  const taps = new Set(out.taps ?? []);
  const states: any[] = [];
  let state = game.init(seed);
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    state = game.step(state, spec.taps ? taps.has(t) : (byTick.get(t) ?? null));
    states.push(state);
  }
  const art = ART[type]!(rev);
  const fxGame = type;

  // Two moments: the first mid-run moment whose feel adds particles (no hold), and the run's end (the hold). The run's
  // end is noted as the stage's observer notes it (arcadeFeedback's first `over`, before that frame is drawn).
  const endAt = states.findIndex((st) => game.isOver(st));
  const momentAt = (() => {
    const on = createCanvas(390, BOX[390]!).getContext("2d") as any;
    const off = createCanvas(390, BOX[390]!).getContext("2d") as any;
    clock = 0;
    for (let i = 0; i < states.length; i++) {
      clock += 1000 / 60;
      forceFeelLive(true);
      art.draw(on, states[i], { width: 390, height: BOX[390]! });
      forceFeelLive(false);
      art.draw(off, states[i], { width: 390, height: BOX[390]! });
      if (fx.arcadeFxStats(on, fxGame).particles > fx.arcadeFxStats(off, fxGame).particles) return i;
    }
    return -1;
  })();
  forceFeelLive(null);
  for (const [which, at] of [["moment", momentAt], ["end", endAt]] as const) {
    if (at < 0) {
      console.log(`${type}: no ${which} in the run (${states.length} ticks)`);
      continue;
    }
    for (const w of [375, 390]) {
      const h = BOX[w]!;
      for (const tag of ["before", "after"] as const) {
        forceFeelLive(tag === "after");
        resetRunEndForTest();
        const c = createCanvas(w, h);
        const ctx = c.getContext("2d") as any;
        clock = 0;
        const frames: { tick: number; held: boolean; png: any }[] = [];
        // After the run's end the stage keeps drawing its last state.
        const last = Math.min(at + AFTER, states.length - 1 + AFTER);
        for (let i = 0; i <= last; i++) {
          clock += 1000 / 60;
          const st = states[Math.min(i, states.length - 1)];
          if (i === endAt) noteRunEnd(type);
          art.draw(ctx, st, { width: w, height: h });
          if (i >= at - BEFORE) {
            const copy = createCanvas(w, h);
            copy.getContext("2d").drawImage(c as any, 0, 0);
            frames.push({ tick: st.tick, held: fx.arcadeFxHoldStats(ctx, fxGame).holding && i > at, png: copy });
          }
        }
        forceFeelLive(null);
        const scale = 0.5;
        const fw = Math.round(w * scale);
        const fh = Math.round(h * scale);
        const sheet = createCanvas(8 + frames.length * (fw + 8), fh + 40);
        const g = sheet.getContext("2d");
        g.fillStyle = "#070709";
        g.fillRect(0, 0, sheet.width, sheet.height);
        frames.forEach((f, k) => {
          const x = 8 + k * (fw + 8);
          g.drawImage(f.png as any, x, 32, fw, fh);
          g.fillStyle = f.held ? "#F2C75C" : "#F5F5F7";
          g.font = "600 13px sans-serif";
          g.fillText(`${which === "end" && k > BEFORE ? "frame" : "tick"} ${which === "end" && k > BEFORE ? k - BEFORE : f.tick}${f.held ? " HELD" : ""}`, x, 20);
        });
        const file = join(OUT, `${type}-${which}-${w}-${tag}.png`);
        writeFileSync(file, sheet.toBuffer("image/png"));
        console.log(`${file}: ${frames.length} frames from tick ${frames[0]?.tick}, ${frames.filter((f) => f.held).length} held`);
      }
    }
  }
}
