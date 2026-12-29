/** Circuit Duel's pictures by real play (recipe.ts): one thumb turning tiles for the win, no turns for the burnout. */
import { CIRCUIT_REV_WIRE, CT_COLS, CT_INPUT_TURN, CT_OPP, circuitGameFor, ctAhead, ctOnBoard } from "../../../src/lib/arcade/circuit";
import { recordInput, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { ctEnterTicks, ctPlan } from "../../circuit-oracle";
import type { Recipes } from "./recipe";

/** The paced player's run with overdrive left alone: the stage holds that itself, so a log's own overdrive is let go. */
function turnsOnly(seed: number): ArcadeInputEvent[] {
  const game = circuitGameFor("normal", CIRCUIT_REV_WIRE);
  const events: ArcadeInputEvent[] = [];
  const every = 9;
  let s = game.init(seed);
  let tapAt = -1_000;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    let ev: ArcadeInputEvent | null = null;
    const ahead = t - tapAt >= every ? ctAhead(s) : null;
    if (ahead) {
      const at = s.pulse ? { x: s.pulse.x, y: s.pulse.y } : null;
      const plan = ctPlan(s, ahead.x, ahead.y, s.pulse ? CT_OPP[s.pulse.to]! : s.src.side, { depth: 8, now: s.tick, enter: ctEnterTicks(s, 10, false), slack: every - 1, budget: 6_000, blind: true }, at);
      const seen = new Set(at ? [`${at.x},${at.y}`] : []);
      const todo = plan.find((step) => {
        const key = `${step.x},${step.y}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return !step.swap && s.grid[step.y * CT_COLS + step.x] !== step.mask;
      });
      if (todo && ctOnBoard(todo.x, todo.y)) {
        ev = { t, k: CT_INPUT_TURN, a: todo.x, b: todo.y, c: 0, d: 0 };
        tapAt = t;
      }
    }
    s = game.step(s, ev ? recordInput(events, ev, game.inputRanges) : null);
  }
  return events;
}

export default {
  easy: { level: "easy", play: (ctx) => ctx.wait(1500) },
  expert: { level: "expert", play: (ctx) => ctx.wait(1500) },
  win: { audit: (p) => ({ events: turnsOnly(p.seed as number) }) },
  "loss-burnout": { audit: () => ({ events: [] }) },
} satisfies Recipes;
