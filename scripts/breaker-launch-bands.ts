/**
 * Breaker's bot figures on brkRev 16 and 17 (docs/arcade-standard/breaker.md "brkRev 17"): the player of
 * bots/breakerCharge.ts at each skill under the human limits, the same reads never standing still ("returns"), and mashing.
 * With them how long the last three bricks took. A tool, not a check.
 *
 *   bun scripts/breaker-launch-bands.ts [--rev=17] [--seeds=24] [--level=normal]
 */
import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { breakerGameFor, brk16Bricks, brk16Parts, brk17Parts, type BrkState } from "../src/lib/arcade/breaker";
import { LEVELS } from "../src/lib/levels/levels";
import { breakerChargeBot } from "./arcade-skill-bands/bots/breakerCharge";
import { ALL_LEVELS, Human, HUMAN_LIMITS } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 24);
const REV = Number(arg("rev") ?? 17);
const q = (a: number[], f: number) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]! : NaN);
const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });

console.log("| Level | Player | Min | P25 | Median | P75 | Max | Parts (median) | Cleared | End s | Last three s: median, p90 | Launches | Charged share |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const level of LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  const game = breakerGameFor(REV, level);
  const row = (name: string, play: (seed: number) => ArcadeInputEvent[]) => {
    const scores: number[] = [];
    const parts: number[][] = [];
    const last: number[] = [];
    const rode: number[] = [];
    const ends: number[] = [];
    let cleared = 0;
    let shots = 0;
    for (let i = 0; i < N; i++) {
      const seed = 4001 + i * 7919;
      const events = new Map(play(seed).map((e) => [e.t, e]));
      let s = game.init(seed) as BrkState;
      let from = -1;
      while (!game.isOver(s)) {
        s = game.step(s, events.get(s.tick + 1) ?? null);
        if (from < 0) {
          const w = brk16Bricks(s);
          if (w.dealt - w.broken <= 3) from = s.tick;
        }
      }
      scores.push(game.score(s));
      parts.push((REV >= 17 ? brk17Parts(s) : brk16Parts(s)).map((p) => p.points));
      rode.push((s.rode ?? 0) / s.maxHp.reduce((a, b) => a + b, 0));
      if (from >= 0) last.push((s.tick - from) / 60);
      ends.push(s.tick / 60);
      if (s.cleared) cleared++;
      shots += s.shots ?? 0;
    }
    const med = parts[0]!.map((_, k) => q(parts.map((p) => p[k]!), 0.5)).join(" / ");
    console.log(`| ${level} | ${name} | ${[0, 0.25, 0.5, 0.75, 1].map((f) => q(scores, f)).join(" | ")} | ${med} | ${cleared} of ${N} | ${q(ends, 0.5).toFixed(0)} | ${q(last, 0.5).toFixed(1)}, ${q(last, 0.9).toFixed(1)} (${last.length}) | ${(shots / N).toFixed(1)} | ${[0.25, 0.5, 0.75].map((f) => q(rode, f).toFixed(2)).join(" / ")} |`);
  };
  const only = arg("players")?.split(",");
  for (const skill of only ? ALL_LEVELS.filter((l) => only.includes(l)) : ALL_LEVELS)
    for (const style of (only ? ["plays"] : ["plays", "returns"]) as ("plays" | "returns")[])
      row(style === "plays" ? skill : `${skill}, never still`, (seed) => breakerChargeBot({ game, seed, rev: REV, human: new Human("breaker", seed, skill, HUMAN_LIMITS) }, { style }).events!);
  row("(launch and leave it)", () => [ev(20, ARCADE_INPUT_BUTTON, 0)]);
  row("(mashing)", (seed) => {
    const h = new Human("breaker-mash", seed, "weak");
    return Array.from({ length: 540 }, (_, i) => ev(i * 10 + 5, i % 2 ? ARCADE_INPUT_BUTTON : ARCADE_INPUT_DRAG, i % 2 ? 0 : h.int(0, 420)));
  });
}
