// Offline witnesses only. No solution is imported by the deal or the stage.
import {
  bubbleGameFor,
  BUB_SPEED,
  BUB_INPUT_SHOT,
  bubRemaining,
  bubCheckpoint,
  type BubState,
} from "../src/lib/arcade/bubble";
import { dragLaunch, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeBubbleRun, replayBubbleRun } from "../src/lib/duel/bubble";
import { inkBridgeGameFor, prepareSkyOracle } from "../src/lib/arcade/inkBridge";
import { inkOracleRun } from "./ink-x200-oracle";
import { roomSeed } from "./arcade-skill-bands/games";
import { appendFileSync } from "node:fs";

const shots = Array.from({ length: 77 }, (_, i) => {
  const angle = ((14 + i * 2) * Math.PI) / 180;
  const { vx, vy } = dragLaunch(220 * Math.cos(angle), -220 * Math.sin(angle), BUB_SPEED)!;
  return { k: BUB_INPUT_SHOT, a: vx, b: vy, c: 2, d: 0 };
});

function solve(seed: number, level: string | null) {
  const game = bubbleGameFor(15, level);
  let s = game.init(seed) as BubState;
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  while (!game.isOver(s) && s.queueAt < s.queue.length) {
    let best = -Infinity,
      choice = shots[0]!;
    for (const shot of shots) {
      let a = game.step(s, { ...shot, t: s.tick + 1 });
      while (a.flightColour && !game.isOver(a)) a = game.step(a, null);
      const gain = bubRemaining(s) - bubRemaining(a);
      const need = (s.banksFull ?? 30) - (s.banks ?? 0);
      const bank = (a.banks ?? 0) > (s.banks ?? 0);
      const conserve = (level === "easy" && (s.combos ?? 0) < 15) || (level === null && need > 0);
      const landed = a.grid.findIndex((v, i) => v && !s.grid[i]);
      const r = Math.floor(landed / 10),
        d = r % 2 ? 0 : -1;
      const pair =
        landed >= 0 &&
        [-1, 1, -10 + d, -9 + d, 10 + d, 11 + d].some((j) => a.grid[landed + j] === a.grid[landed]);
      const gap = a.grid.findLastIndex(Boolean);
      const value =
        (a.dead ? -1000 : 0) +
        (bank && need > 0 ? (level === null ? 20 : 2) : 0) +
        (gain > 0 ? 12 : 0) +
        (conserve && gain > 0 ? -Math.min(gain, 10) : gain) -
        (a.tick - s.tick) / 50 +
        (pair ? 2 : 0) -
        Math.floor(gap / 10) * 0.75;
      if (value > best) {
        best = value;
        choice = shot;
      }
    }
    const ev = { ...choice, t: s.tick + 1 };
    events.push(ev);
    do {
      s = game.step(s, s.tick + 1 === ev.t ? ev : null);
      if (s.tick % 300 === 0) checkpoints.push(bubCheckpoint(s));
    } while (!game.isOver(s) && (s.flightColour || s.tick < ev.t + 18));
  }
  const raw = encodeBubbleRun({
    seed,
    events,
    checkpoints,
    claimedScore: game.score(s),
    endTick: s.tick,
  });
  const r = replayBubbleRun(seed, raw, 15, level);
  return { score: r.flagged ? -1 : r.score, events, banks: s.banks, tick: s.tick };
}

{
  const [, , type, out, count, first] = process.argv;
  const levels = ["normal", "hard", "expert", "easy"] as const;
  const totals = [0, 0, 0, 0];
  for (
    let n = Number(first ?? 0);
    Math.min(
      ...totals.filter(
        (_, i) => !process.argv[6] || process.argv[6].split(",").includes(levels[i]!),
      ),
    ) < Number(count);
    n++
  ) {
    for (const [i, name] of levels.entries()) {
      if (
        (process.argv[6] && !process.argv[6].split(",").includes(name)) ||
        totals[i]! >= Number(count)
      )
        continue;
      const seed = roomSeed(n),
        level = name === "normal" ? null : name;
      if (type === "inkbridge") prepareSkyOracle(seed, level, 18);
      const r = type === "bubble" ? solve(seed, level) : inkOracleRun(seed, 18, level);
      console.log(name, n, r.score, "banks" in r ? r.banks : r.replayed, totals[i]);
      if (r.score === 200 && (!("replayed" in r) || r.replayed === 200)) {
        const plan = type === "inkbridge" ? inkBridgeGameFor(18, level).init(seed) : null;
        const layout = plan && {
          rng: plan.rng,
          list: plan.list.map(
            ({ ref, refT0, trickRef, trickT0, starRef, starT0, liveHand, liveRef, ...rest }) =>
              rest,
          ),
        };
        appendFileSync(
          out!,
          JSON.stringify({ type, level, seed, events: r.events, layout }) + "\n",
        );
        totals[i]!++;
      }
    }
  }
}
