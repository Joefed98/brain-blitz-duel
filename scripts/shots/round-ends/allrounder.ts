/** All-Rounder's pictures by real play (recipe.ts): a master's meeting for the win, a beginner's for the loss, a master's vault on the level's own deal mid-play. */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { AR_DO, AR_VAULT, arEvent, rounderAdvance, rounderInit } from "../../../src/lib/arcade/allrounder";
import { ROUNDER_WIN } from "../../../src/lib/arcade/allrounder.hud";
import type { Level } from "../../../src/lib/levels/levels";
import { meet, player } from "../../allrounder-players";
import { played } from "./liveDeal";
import { seedOf } from "./play";
import type { Recipes } from "./recipe";

const run = (seed: number, level: Level, hands: "master" | "beginner", salt = 1): ArcadeInputEvent[] => meet(seed, level, player(hands, salt)).log.map((e) => ({ t: e.t, k: e.k, a: e.a, b: e.b, c: 0, d: 0 }));
/** A master's run, and the tick the first vault's pole is well bent. */
const bent = (seed: number, level: Level) => {
  const events = run(seed, level, "master");
  const at = new Map(events.map((e) => [e.t, e]));
  const s = rounderInit(seed, level);
  while (!s.ended && !(arEvent(s) === AR_VAULT && s.act === AR_DO.bend && s.ak > 24)) rounderAdvance(s, at.get(s.tick + 1) ?? null);
  return { events, at: s.tick };
};
/** The first beginner whose meeting falls short. */
function short(seed: number): ArcadeInputEvent[] {
  for (let salt = 1; salt < 40; salt++) if (meet(seed, "normal", player("beginner", salt)).score < ROUNDER_WIN) return run(seed, "normal", "beginner", salt);
  throw new Error("allrounder: no beginner fell short");
}

export default {
  easy: { level: "easy", play: played("allrounder", "easy", bent) },
  expert: { level: "expert", play: played("allrounder", "expert", bent) },
  win: { audit: (p) => ({ events: run(seedOf(p), "normal", "master") }) },
  "loss-short": { audit: (p) => ({ events: short(seedOf(p)) }) },
} satisfies Recipes;
