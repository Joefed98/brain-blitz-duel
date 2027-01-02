/**
 * Flail's skill table on the thrown ball (flailRev 3): the four computer players over `deals` deals a level (a tool). A process
 * a level.   bun scripts/flail-throw-skill.ts [deals=40] [level] [--json]
 */
import { spawn } from "node:child_process";
import { flailThrowParts, flailThrowScore } from "../src/lib/arcade/flailThrow";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { playThrow, THROW_PLAYERS, type ThrowPlayer } from "./flail-throw-bots";

export interface ThrowRow {
  level: Level;
  who: ThrowPlayer;
  low: number;
  mid: number;
  high: number;
  parts: number[];
  cleared: number;
  lost: number;
  secs: number;
  throws: number;
  each: number;
  home: number;
  chained: number;
  wave: number;
  sizes: number[];
  pace: number[];
  neat: number[];
}
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
export function throwRow(level: Level, who: ThrowPlayer, deals: number): ThrowRow {
  const got = Array.from({ length: deals }, (_, i) => playThrow(1000 + i * 7919, level, THROW_PLAYERS[who], i * 31 + 5));
  const scores = got.map((g) => flailThrowScore(g.s)).sort((a, b) => a - b);
  const all = got.flatMap((g) => g.cuts);
  const sizes = Array.from({ length: 13 }, (_, n) => +(all.filter(([o, h]) => Math.min(12, o + h) === n).length / deals).toFixed(1));
  return {
    level, who, low: scores[Math.floor(deals * 0.1)]!, mid: scores[deals >> 1]!, high: scores[Math.floor(deals * 0.9)]!,
    parts: [0, 1, 2, 3, 4].map((k) => Math.round(mean(got.map((g) => flailThrowParts(g.s)[k]!.points)))),
    cleared: Math.round((100 * got.filter((g) => g.s.ended === 1).length) / deals), lost: Math.round((100 * got.filter((g) => g.s.ended === 2).length) / deals),
    secs: Math.round(mean(got.map((g) => g.s.tick)) / 60), throws: +mean(got.map((g) => g.s.throws)).toFixed(1), each: +mean(all.map(([o, h]) => o + h)).toFixed(2), home: +mean(all.map(([, h]) => h)).toFixed(2),
    chained: Math.round(mean(got.map((g) => g.s.chained))), wave: +mean(got.map((g) => g.s.wave + 1)).toFixed(1), sizes,
    pace: [0, 1, 2, 3, 4, 5].map((w) => Math.round(mean(got.map((g) => g.s.pace[w]! / 6)))), neat: [0, 1, 2, 3, 4, 5].map((w) => Math.round(mean(got.map((g) => g.s.neat[w]! / 6)))),
  };
}
if (import.meta.main) {
  const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const deals = Number(args[0] ?? 40);
  const only = args[1] as Level | undefined;
  const line = (r: ThrowRow) => `${r.level.padEnd(7)}${r.who.padEnd(9)} ${String(r.low).padStart(3)} ${String(r.mid).padStart(3)} ${String(r.high).padStart(3)}  parts ${r.parts.join("/").padEnd(15)} cleared ${r.cleared}% lost ${r.lost}% ${r.secs}s wave ${r.wave}  throws ${r.throws} each ${r.each} home ${r.home} chain ${r.chained}  pace ${r.pace.join(" ")}  neat ${r.neat.join(" ")}`;
  if (only) {
    for (const who of Object.keys(THROW_PLAYERS) as ThrowPlayer[]) {
      const r = throwRow(only, who, deals);
      console.log(process.argv.includes("--json") ? JSON.stringify(r) : line(r));
    }
  } else {
    const out = await Promise.all(LEVELS.map((l) => new Promise<string>((done) => {
      const p = spawn("bun", [import.meta.path, String(deals), l, ...process.argv.slice(2).filter((a) => a.startsWith("--"))], { stdio: ["ignore", "pipe", "inherit"] });
      let text = "";
      p.stdout.on("data", (b: Buffer) => (text += b.toString()));
      p.on("close", () => done(text));
    })));
    process.stdout.write(out.join(""));
  }
}
