/**
 * Coral Pop's planning player on bubbleRev 16 (scripts/coral-roots-deal.ts): a beam search over whole shots on the reef,
 * the gun's loaded bubble and the next one, as a player sees them. An angle counts only when half a degree either side of
 * it lands in the same cell, so every shot it takes is one a careful finger can repeat. It wants a clear reef in as few
 * shots as it can find.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { bubbleRootsGame, bubV16Aim, bubV16Landing, bubV16RulesOf, bubDangerLine, bubCellY, BUB_CHEST, BUB_COLS, BUB_INPUT_SHOT, BUB_INPUT_SWAP, BUB_R, BUB_SPEED, BUB_V12_FAST_MAX, type BubState } from "../src/lib/arcade/bubble";
import type { BankLevel } from "./strategy-deal-lib";

/** The release for an angle from straight up, in half degrees. */
export function shotAt(halfDegrees: number): { a: number; b: number } {
  const r = (halfDegrees * Math.PI) / 360;
  return { a: Math.round(BUB_SPEED * Math.sin(r)), b: -Math.round(BUB_SPEED * Math.cos(r)) };
}
const WIDEST = 156;

interface Node {
  grid: number[];
  roots: number[];
  orig: number[];
  now: number;
  next: number;
  at: number;
  shots: number;
  descents: number;
  value: number;
  from: Node | null;
  swap: boolean;
  aim: number;
}

/** The cells a repeatable shot can reach, each with the middle angle of its widest run. */
function reachable(grid: readonly number[], descents: number, step: number): { cell: number; aim: number }[] {
  const best = new Map<number, { aim: number; width: number }>();
  let cell = -1;
  let from = 0;
  const close = (to: number) => {
    const width = to - from;
    if (cell >= 0 && width >= 2 && width > (best.get(cell)?.width ?? 0)) best.set(cell, { aim: Math.round((from + to) / 2), width });
  };
  for (let h = -WIDEST; h <= WIDEST + step; h += step) {
    const { a, b } = shotAt(h);
    const hit = h > WIDEST ? -1 : (bubV16Aim(grid, descents, a, b)?.cell ?? -1);
    if (hit === cell) continue;
    close(h - step);
    cell = hit;
    from = h;
  }
  return [...best].map(([c, v]) => ({ cell: c, aim: v.aim }));
}

/** The fewest shots found to clear a level's reef, as its shots in order; null where the beam finds none. */
export function coralPlan(seed: number, level: BankLevel, beam: number, most: number): { swap: boolean; aim: number }[] | null {
  const s = bubbleRootsGame(level).init(seed) as BubState;
  const rules = bubV16RulesOf(s);
  const danger = bubDangerLine(s);
  const root: Node = { grid: s.grid, roots: s.roots!, orig: s.orig!, now: s.queue[0]!, next: s.queue[1]!, at: 2, shots: 0, descents: 0, value: 0, from: null, swap: false, aim: 0 };
  let front: Node[] = [root];
  for (let shot = 1; shot <= most; shot++) {
    const seen = new Map<string, Node>();
    for (const n of front) {
      const spots = reachable(n.grid, n.descents, 1);
      for (const swap of n.now === n.next ? [false] : [false, true]) {
        const colour = swap ? n.next : n.now;
        const kept = swap ? n.now : n.next;
        for (const { cell, aim } of spots) {
          const out = bubV16Landing(n.grid, n.roots, cell, colour);
          const orig = out.popped.length || out.fallen.length ? [...n.orig] : n.orig;
          if (orig !== n.orig) for (const i of [...out.popped, ...out.fallen]) orig[i] = 0;
          const descents = n.descents + (shot % rules.every === 0 ? 1 : 0);
          let left = 0;
          let stray = 0;
          let low = 0;
          for (let i = 0; i < out.grid.length; i++) {
            if (!out.grid[i]) continue;
            low = Math.floor(i / BUB_COLS);
            if (orig[i]) left += out.grid[i] === BUB_CHEST ? 0.5 : 1;
            else stray += 1;
          }
          const made: Node = { grid: out.grid, roots: out.roots, orig, now: kept, next: s.queue[n.at]!, at: n.at + 1, shots: shot, descents, value: left + stray * 0.7 + out.roots.length * 2, from: n, swap, aim };
          if (left === 0) {
            const plan: { swap: boolean; aim: number }[] = [];
            for (let p: Node = made; p.from; p = p.from) plan.unshift({ swap: p.swap, aim: p.aim });
            return plan;
          }
          if (bubCellY(low, descents) + BUB_R >= danger) continue;
          const key = `${out.grid.join("")}|${kept}`;
          if (!seen.has(key)) seen.set(key, made);
        }
      }
    }
    front = [...seen.values()].sort((a, b) => a.value - b.value).slice(0, beam);
    if (!front.length) return null;
  }
  return null;
}

/** Plays a plan with `gap` ticks before every shot (and half that before a swap), as an input log. */
export function coralLog(seed: number, level: BankLevel, plan: readonly { swap: boolean; aim: number }[], gap: number): ArcadeInputEvent[] {
  const game = bubbleRootsGame(level);
  let s = game.init(seed) as BubState;
  const events: ArcadeInputEvent[] = [];
  const wait = (ticks: number) => {
    for (let k = 0; k < ticks && !game.isOver(s); k++) s = game.step(s, null) as BubState;
  };
  const act = (k: number, a = 0, b = 0, c = 0) => {
    const e = { t: s.tick + 1, k, a, b, c, d: 0 } as ArcadeInputEvent;
    events.push(e);
    s = game.step(s, e) as BubState;
  };
  for (const { swap, aim } of plan) {
    if (swap) {
      wait(gap);
      act(BUB_INPUT_SWAP);
    }
    wait(gap);
    const { a, b } = shotAt(aim);
    act(BUB_INPUT_SHOT, a, b, BUB_V12_FAST_MAX);
    while (s.flightColour && !game.isOver(s)) s = game.step(s, null) as BubState;
  }
  return events;
}
