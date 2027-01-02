/**
 * Return to Sender's oracle on senderRev 3 (1 Jan 2027): finds an input log that scores exactly 200 on a seed, or says it can't.
 * A wave at a time: each wave is played many ways by a steady hand from the best few states so far, and only tries that send every
 * ship its own missile with the city untouched go on. Scripts only; the log is what counts, and the server's replay scores it.
 *
 *   bun scripts/sender-volley-oracle.ts [seeds=10] [level…]   how many it proves, and how long each run takes
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { volleyInit, volleyScore, type VolleyState } from "../src/lib/arcade/senderVolley";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";
import { volleyPlayFrom, type VolleyHand } from "./sender-volley-bots";

const STEADY: VolleyHand = { blink: 1, gather: 1, lead: 1, power: 1, mix: 0, timing: 0.5, place: 1, notice: 0.5, off: 5, offSd: 1 };
interface Line {
  s: VolleyState;
  events: ArcadeInputEvent[];
}
const clean = (s: VolleyState): boolean => s.returned === s.sunk && s.domes.every((d) => d === 2) && s.ended < 2;

export function senderVolleyOracle(seed: number, level: Level, tries = 14, keep = 3): Line | null {
  let lines: Line[] = [{ s: volleyInit(seed, level), events: [] }];
  const waves = lines[0]!.s.plan.waves.length;
  for (let wave = 0; wave < waves; wave++) {
    const next: Line[] = [];
    // A wave nothing came through is tried for longer before the seed is given up.
    for (let round = 0; round < 4 && next.length < keep; round++)
      for (const [i, line] of lines.entries())
        for (let t = 0; t < tries; t++) {
          const human = new Human("sender-volley-oracle", seed ^ Math.imul(wave * 64 + round * 16 + i + 1, 0x9e3779b1) ^ (t << 20), "elite");
          const run = volleyPlayFrom(line.s, { ...STEADY, gather: t % 3 === 2 ? 0 : 1 }, human, 1, (s) => !clean(s) || (s.wave === wave && !s.ships.length && !s.shots.length && wave < waves - 1));
          if (clean(run.state) && (wave < waves - 1 || run.state.ended === 1)) next.push({ s: run.state, events: [...line.events, ...run.events] });
        }
    if (!next.length) return null;
    // Two full houses first, then the soonest done.
    lines = next.sort((a, b) => Math.min(2, b.s.full) - Math.min(2, a.s.full) || a.s.tick - b.s.tick).slice(0, keep);
  }
  return lines.find((l) => volleyScore(l.s) === 200) ?? null;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const n = Number(args[0] ?? 10);
  for (const level of (args.length > 1 ? args.slice(1) : LEVELS) as Level[]) {
    const from = Date.now();
    const got = Array.from({ length: n }, (_, i) => senderVolleyOracle(90_000 + i * 131, level));
    const done = got.filter((g) => g !== null);
    console.log(`${level}: ${done.length} of ${n}, ${done.map((g) => Math.round(g.s.tick / 60)).join(" ")}s, ${Math.round((Date.now() - from) / n)} ms a seed`);
  }
}
