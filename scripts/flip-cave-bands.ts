/**
 * Roofbound's bot figures on flipRev 16 (22 Dec 2026; docs/arcade-standard/flip.md "flipRev 16"): the player of
 * bots/flipCave.ts at each skill, with mashing beside them. A tool, not a check.
 *
 *   bun scripts/flip-cave-bands.ts [--seeds=24] [--level=normal]
 */
import { caveGameFor, type CaveState } from "../src/lib/arcade/flipCave";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ACTION_LEVELS, dealCandidates } from "./action-gameplay-lib";
import { flipCaveBot } from "./arcade-skill-bands/bots/flipCave";
import { ALL_LEVELS, Human } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 24);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
console.log("| Level | Player | Min | P25 | Median | P75 | Max | Clean gates | Gold |\n|---|---|---|---|---|---|---|---|---|");
for (const level of ACTION_LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  const game = caveGameFor(level);
  const row = (name: string, input: (seed: number) => (s: CaveState) => ArcadeInputEvent | null) => {
    const ends = dealCandidates(N, 0x4650).map((seed) => {
      const next = input(seed);
      let s = game.init(seed) as CaveState;
      while (!s.ended) s = game.step(s, next(s)) as CaveState;
      return s;
    });
    const scores = ends.map((s) => game.score(s));
    console.log(`| ${level} | ${name} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${q(ends.map((s) => s.cave.clean), 0.5)} | ${q(ends.map((s) => s.cave.golds), 0.5)} |`);
  };
  for (const skill of ALL_LEVELS)
    row(skill, (seed) => {
      const at = new Map(flipCaveBot({ game, seed, rev: 16, human: new Human("flip", seed, skill), fixes: true } as never).events!.map((e) => [e.t, e]));
      return (s) => at.get(s.tick + 1) ?? null;
    });
  row("(mashing flips)", () => (s) => (s.tick % 12 ? null : { t: s.tick + 1, k: 0, a: 0, b: 0, c: 0, d: 0 }));
  row("(mashing any way)", (seed) => {
    const h = new Human("flip-mash", seed, "weak");
    return (s) => (s.tick % 12 ? null : { t: s.tick + 1, k: 0, a: h.int(-1, 1), b: 0, c: 0, d: 0 });
  });
}
