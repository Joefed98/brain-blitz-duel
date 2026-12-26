/**
 * How long Breaker's last three bricks take on brkRev 16 and on 17, from the same three (docs/arcade-standard/breaker.md
 * "brkRev 17"). Each start is a real one: a run played down to three bricks, its wall put on a fresh court with the clock,
 * the lives and the ball's speed it had there, no powers left, then played on by the same player under each stamp with no
 * buzzer. A tool, not a check.
 *
 *   bun scripts/breaker-last-bricks.ts [--seeds=40] [--level=normal] [--players=average,good,great,elite]
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { breakerGameFor, brk16Bricks, brkPaddleY, BRK_BALL_R_FP, type BrkState } from "../src/lib/arcade/breaker";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { breakerChargeBot } from "./arcade-skill-bands/bots/breakerCharge";
import { Human, HUMAN_LIMITS, type SkillLevel } from "./arcade-skill-bands/human";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const N = Number(arg("seeds") ?? 40);
const q = (a: number[], f: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * f)]!;
const left = (s: BrkState) => brk16Bricks(s).dealt - brk16Bricks(s).broken;
/** The run's own state the moment three bricks are left, from a flawless player on brkRev 17 (null: it never got there). */
function three(level: Level, seed: number): BrkState | null {
  const game = breakerGameFor(17, level);
  const events = new Map(breakerChargeBot({ game, seed, rev: 17, human: new Human("breaker-three", seed, "elite", HUMAN_LIMITS) }).events!.map((e) => [e.t, e]));
  let s = game.init(seed) as BrkState;
  while (!game.isOver(s) && left(s) > 3) s = game.step(s, events.get(s.tick + 1) ?? null);
  return left(s) === 3 && !game.isOver(s) ? s : null;
}
console.log("| Level | Player | Starts | brkRev 16: median, p90 s | brkRev 17: median, p90 s | Longest wait for a break, 16 → 17: median | p90 |\n|---|---|---|---|---|---|---|");
for (const level of LEVELS) {
  if (arg("level") && arg("level") !== level) continue;
  const starts: { seed: number; s: BrkState }[] = [];
  for (let i = 0; i < N * 3 && starts.length < N; i++) {
    const s = three(level, 6007 + i * 7919);
    if (s) starts.push({ seed: 6007 + i * 7919, s });
  }
  for (const skill of (arg("players")?.split(",") ?? ["average", "good", "great", "elite"]) as SkillLevel[]) {
    const out = [16, 17].map((rev) => {
      const base = breakerGameFor(rev, level);
      const spans: number[] = [];
      const waits: number[] = [];
      for (const { seed, s: at } of starts) {
        const init: BrkState = { ...(base.init(seed) as BrkState), bricks: at.bricks.slice(), hits: at.hits, tick: 0, lives: 99, acted: 1, gold: at.gold.map(() => 0) };
        init.balls = [{ x: init.paddleX * 256, y: brkPaddleY(init) * 256 - BRK_BALL_R_FP, vx: 0, vy: 0, spam: 0, d: 1, c: 0 }];
        const game = { ...base, init: () => init };
        let s = init;
        let last = 0;
        let wait = 0;
        const events = new Map<number, ArcadeInputEvent>(breakerChargeBot({ game, seed, rev, human: new Human("breaker-last", seed, skill, HUMAN_LIMITS) }).events!.map((e) => [e.t, e]));
        while (!game.isOver(s)) {
          const was = left(s);
          s = game.step(s, events.get(s.tick + 1) ?? null);
          if (left(s) < was) {
            wait = Math.max(wait, s.tick - last);
            last = s.tick;
          }
        }
        if (!s.cleared) wait = Math.max(wait, s.tick - last);
        spans.push(s.tick / 60);
        waits.push(wait / 60);
      }
      return { spans, waits };
    });
    const f = (a: number[]) => `${q(a, 0.5).toFixed(1)}, ${q(a, 0.9).toFixed(1)}`;
    console.log(`| ${level} | ${skill} | ${starts.length} | ${f(out[0]!.spans)} | ${f(out[1]!.spans)} | ${q(out[0]!.waits, 0.5).toFixed(1)} → ${q(out[1]!.waits, 0.5).toFixed(1)} | ${q(out[0]!.waits, 0.9).toFixed(1)} → ${q(out[1]!.waits, 0.9).toFixed(1)} |`);
  }
}
