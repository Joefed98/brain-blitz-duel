/** Top Bins' moments for looks-stills.ts: the oracle's own run, stopped where the signed pictures stand. */
import { FK8_AIM, FK8_FLIGHT, FK8_INPUT_FLICK, FK8_INPUT_MODE, FK8_INPUT_RUN, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_WIDE, FK8_OVER, FK8_SETTLE, fk8Init, fk8MeetTick, fk8Score, fk8Step, type Fk8State } from "../../../src/lib/arcade/freekickV8";
import { fk10Pack } from "../../../src/lib/arcade/freekickV10";
import { FREEKICK_CHECKPOINT_INTERVAL, freekickCheckpoint, type FreekickCheckpoint, type FreekickState } from "../../../src/lib/arcade/freekick";
import { encodeFreekickRun } from "../../../src/lib/duel/freekick";
import { FREEKICK10_DEAL } from "../../../src/lib/duel/freekickDealV10.server";
import { FK10_RUN, fk10Plan, type Fk10Flick } from "../../sports-controls/freekick-oracle";
import type { Still } from "../looks-stills";

const seedOf = (level: string) => FREEKICK10_DEAL[level as "normal"][0]!;
export const puzzle = (level: string) => ({ type: "freekick", seed: seedOf(level), freekickRev: 10, timeLimitMs: 93_000, ...(level === "normal" ? {} : { level }) });

/** Every state of a run, with some kicks spoiled. */
function run(level: string, wrong: Record<number, Partial<Fk10Flick>>, pass: number[] = [], log: unknown[] = []): Fk8State[] {
  const plan = fk10Plan(seedOf(level), level as "normal")!;
  let s = fk8Init(seedOf(level), level as "normal", 10);
  const all = [s];
  let ran = -1;
  while (s.phase !== FK8_OVER && all.length < 5400) {
    let e: { t: number; k: number; a: number; b: number; c: number; d: number } | null = null;
    const t = s.tick + 1;
    if (s.phase === FK8_AIM) {
      const f = { ...plan[s.k]!, ...wrong[s.k] };
      const m = pass.includes(s.k) ? 1 : f.mode;
      if (s.mode !== m) e = { t, k: FK8_INPUT_MODE, a: m, b: 0, c: 0, d: 0 };
      else if (s.k !== ran && (m === 0 ? s.tick - s.phaseTick >= 26 : s.tick >= fk8MeetTick(s) - FK10_RUN)) (ran = s.k), (e = { t, k: FK8_INPUT_RUN, a: 1, b: 0, c: 0, d: 0 });
      else if (s.k === ran && s.tick >= (s.runAt ?? 0) + FK10_RUN) e = { t, k: FK8_INPUT_FLICK, a: f.a, b: f.b, c: fk10Pack(f.low, f.side), d: f.d };
    }
    if (e) log.push(e);
    s = fk8Step(s, e as never);
    all.push(s);
  }
  return all;
}
/** A run with two misses, as the phone would send it: the reveal's picture (looks-stills.ts --reveal). */
export function answer(level: string): string {
  const events: unknown[] = [], checkpoints: FreekickCheckpoint[] = [];
  const all = run(level, { 3: { a: 0, b: 60 }, 7: { d: 200 } }, [], events);
  for (const s of all) if (s.tick && s.tick % FREEKICK_CHECKPOINT_INTERVAL === 0) checkpoints.push(freekickCheckpoint(s as unknown as FreekickState));
  const end = all[all.length - 1]!;
  return encodeFreekickRun({ seed: seedOf(level), claimedScore: fk8Score(end), events: events as never, endTick: end.tick, checkpoints });
}
export function stills(level: string): Record<string, Still> {
  const good = run(level, {});
  const kick = (r: Fk8State[], k: number, ph: number, n = 0) => r.filter((s) => s.k === k && s.phase === ph)[n]!;
  const last = (r: Fk8State[]) => r[r.length - 1]!;
  const outs = (s: Fk8State, o: number[], flags: number[]): Fk8State => ({ ...s, outs: o, flags });
  // The signed count: five taken (white, gold, dark, white, gold), the sixth to come.
  const count = [1, 1, 3, 1, 1, -1, -1, -1, -1, -1], corner = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0];
  const mid5 = (s: Fk8State): Fk8State => outs(s, count.map((o, i) => (i < 5 ? o : (s.outs[i] ?? -1))), corner.map((f, i) => (i < 5 ? f : (s.flags[i] ?? 0))));
  const flight = good.filter((s) => s.k === 5 && s.phase === FK8_FLIGHT);
  const saved = run(level, { 9: { a: 0, low: 40, b: 3300, d: 0 } });
  const wide = run(level, { 9: { a: -420, low: 70, b: 4600, d: 0 } });
  const lost = (s: Fk8State, o: number): Fk8State => outs(s, [1, 1, 3, 1, 1, 1, 2, 1, 3, o], corner);
  return {
    mid: { state: mid5(kick(good, 5, FK8_AIM, 20)) },
    plant: { state: mid5(good.filter((s) => s.k === 5 && s.phase === FK8_AIM && (s.runAt ?? -1) >= 0).at(-1)!) },
    hit: { state: mid5(flight[1]!) },
    follow: { state: mid5(flight[9]!) },
    fly: { state: mid5(flight[Math.floor(flight.length * 0.6)]!) },
    goal: { state: mid5(kick(good, 5, FK8_SETTLE, 6)) },
    save: { state: kick(saved, 9, FK8_SETTLE, 4) },
    win: { state: last(good), end: { result: "win" }, p: 0.3 },
    winend: { state: last(good), end: { result: "win" }, p: 1 },
    clock: { state: outs(kick(good, 9, FK8_AIM, 20), [1, 1, 3, 1, 1, 1, 2, 1, 3, 6], corner), end: { result: "loss", cause: "clock" }, p: 1 },
    box: { state: last(good), end: { result: "win" }, p: 1, box: { score: "200", parts: [["Goals", 160], ["Top corners", 40]], line: "10 of 10 scored" } },
    boxloss: { state: lost(last(saved), FK8_OUT_SAVED), end: { result: "loss", cause: "save" }, p: 1, box: { score: "106", parts: [["Goals", 96], ["Top corners", 10]], line: "6 of 10 scored" } },
    saveend: { state: lost(last(saved), FK8_OUT_SAVED), end: { result: "loss", cause: "save" }, p: 1 },
    wood: { state: lost(last(wide), FK8_OUT_WIDE), end: { result: "loss", cause: "woodwork" }, p: 0.35 },
    woodend: { state: lost(last(wide), FK8_OUT_WIDE), end: { result: "loss", cause: "woodwork" }, p: 1 },
  };
}
void FK8_OUT_GOAL;
