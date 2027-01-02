/**
 * Coral Pop's planning player on bubbleRev 17 (scripts/coral-shots-deal.ts): a beam search over whole shots on the reef,
 * with the loaded bubble, the next one and the earned shots, as a player sees them. An angle counts only when half a degree
 * either side of it does the same, so every shot it takes is one a careful finger can repeat. It wants a clear reef in as
 * few ordinary shots as it can find.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { bubbleShotsGame, BUB_CHEST, BUB_INPUT_ARM, BUB_INPUT_SHOT, BUB_INPUT_SWAP, BUB_V12_FAST_MAX, type BubState } from "../src/lib/arcade/bubble";
import { options, shotAt } from "./coral-shots-lib";
import type { BankLevel } from "./strategy-deal-lib";

export interface CoralShot {
  swap: boolean;
  /** 0 the coloured bubble, else the earned shot put in the gun first. */
  arm: number;
  aim: number;
}
interface Node {
  s: BubState;
  value: number;
  from: Node | null;
  shot: CoralShot | null;
}

/** What is left to do: the reef's own bubbles, strays, roots; less what the seats already hold. */
function left(s: BubState): number {
  let n = s.roots!.length * 2.5 - s.seats!.reduce((a, v) => a + v, 0) * 2.5 - (s.run ?? 0) * 0.5 - (s.pair ?? 0);
  s.grid.forEach((v, i) => {
    if (v) n += !s.orig![i] ? 0.7 : v === BUB_CHEST ? 0.5 : 1;
  });
  return n;
}

/** The fewest shots found to clear a level's reef, in order; null where the beam finds none within `most` ordinary shots. */
export function coralPlan(seed: number, level: BankLevel, beam: number, most: number): CoralShot[] | null {
  let front: Node[] = [{ s: bubbleShotsGame(level).init(seed) as BubState, value: 0, from: null, shot: null }];
  // An earned shot costs nothing, so a turn here is one shot of either kind, and the count that matters is the state's own.
  for (let turn = 0; turn < most + 8 && front.length; turn++) {
    const seen = new Map<string, Node>();
    for (const n of front)
      for (const o of options(n.s, 1, 2)) {
        const s = o.after;
        if (s.shots > most || s.dead) continue;
        const made: Node = { s, value: left(s) + s.shots * 1.5, from: n, shot: { swap: o.swap, arm: o.arm, aim: o.aim } };
        if (s.cleared) {
          const plan: CoralShot[] = [];
          for (let p: Node = made; p.from; p = p.from) plan.unshift(p.shot!);
          return plan;
        }
        const key = `${s.grid.join("")}|${s.queue[s.queueAt]}|${s.seats!.join("")}|${s.shots}`;
        if (made.value < (seen.get(key)?.value ?? Infinity)) seen.set(key, made);
      }
    front = [...seen.values()].sort((a, b) => a.value - b.value).slice(0, beam);
  }
  return null;
}

/** Plays a plan with `gap` ticks before every input once the gun is free, as an input log. */
export function coralLog(seed: number, level: BankLevel, plan: readonly CoralShot[], gap: number): ArcadeInputEvent[] {
  const game = bubbleShotsGame(level);
  let s = game.init(seed) as BubState;
  const events: ArcadeInputEvent[] = [];
  const act = (k: number, a = 0, b = 0, c = 0) => {
    for (let n = 0; n < gap && !game.isOver(s); n++) s = game.step(s, null) as BubState;
    if (game.isOver(s)) return;
    const e = { t: s.tick + 1, k, a, b, c, d: 0 } as ArcadeInputEvent;
    events.push(e);
    s = game.step(s, e) as BubState;
  };
  for (const { swap, arm, aim } of plan) {
    if (swap) act(BUB_INPUT_SWAP);
    if (arm) act(BUB_INPUT_ARM, arm);
    const { a, b } = shotAt(aim);
    act(BUB_INPUT_SHOT, a, b, BUB_V12_FAST_MAX);
    while ((s.flightColour || s.busy) && !game.isOver(s)) s = game.step(s, null) as BubState;
  }
  return events;
}
