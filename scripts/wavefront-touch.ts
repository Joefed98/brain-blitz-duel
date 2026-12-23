import assert from "node:assert/strict";
import {
  wavDragZoneTop,
  WAV_V14_HOLD,
  WAV_V14_LIFT,
  wavefrontGameFor,
} from "../src/lib/arcade/wavefront";
import { recordInput, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { Level } from "../src/lib/levels/levels";

type Game = ReturnType<typeof wavefrontGameFor>;
export function experiment(version: "A" | "C", level: Level): Game {
  const base = wavefrontGameFor(18, level);
  if (version === "A") return base;
  assert(level === "expert");
  return {
    ...base,
    init(seed: number) {
      const s = base.init(seed);
      assert(
        s.lv && "upFrom" in s.lv && s.lv.upFrom === 3 && s.lv.volley === 3 && s.lv.upOdds === 1,
      );
      return { ...s, lv: { ...s.lv, upFrom: 4 } };
    },
  };
}

// One captured finger at a fixed y in the bottom quarter. As on the canvas,
// repeated identical payloads are coalesced, one change per simulation tick.
export function pointer(game: Game, height: number) {
  let held = false;
  const events: ArcadeInputEvent[] = [];
  function sample(t: number, a: number, c: number) {
    const y = height - 30;
    assert(Number.isInteger(a) && a >= 0 && a <= 390);
    if (c === WAV_V14_HOLD) {
      assert(!held && y >= wavDragZoneTop(height));
      held = true;
    } else {
      assert(held);
      if (c === WAV_V14_LIFT) held = false;
      else assert.equal(c, 0);
    }
    const last = events.at(-1);
    if (last && last.a === a && last.c === c) return null;
    const e = { t, k: ARCADE_INPUT_DRAG, a, b: 0, c, d: 0 };
    const recorded = recordInput(events, e, game.inputRanges);
    assert(recorded && recorded.a === a && recorded.c === c);
    return recorded;
  }
  return { sample, events };
}
